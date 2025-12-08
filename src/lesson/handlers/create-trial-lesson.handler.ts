import { CommandHandler, EventBus, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { SetLessonCommand } from "../commands/set-lesson.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Lesson, LESSON_STATUS, LESSON_TYPES } from "../entities/lesson.entity";
import { Equal, In, LessThan, LessThanOrEqual, MoreThan, MoreThanOrEqual, Repository } from "typeorm";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { ConflictException, HttpException, BadRequestException } from "@nestjs/common";
import { GetMentorProfileQuery } from "src/mentor_profile/queries/get-mentor-profile.query";
import { LESSON_DURATION } from "src/payment/types";
import { MentorAvailability } from "src/mentor-availability/entities/mentor-availability.entity";
import { addMinutesToTime, formatDateToISO, parseISOToDate } from "src/common";
import { CreateTrialLessonCommand } from "../commands/create-trial-lesson.command";
import { LessonCompleteEvent } from "../events/lesson-completed.event";

@CommandHandler(CreateTrialLessonCommand)
export class CreateTrialLessonHandler implements ICommandHandler<CreateTrialLessonCommand> {
    constructor(
        @InjectRepository(Lesson) private readonly lessons: Repository<Lesson>,
        @InjectRepository(StudentProfile)
        private readonly studentProfileRepository: Repository<StudentProfile>,
        private queryBus: QueryBus,
        private eventBus: EventBus,
        @InjectRepository(MentorAvailability) private readonly availabilityRepo: Repository<MentorAvailability>,
    ){}

    async execute(command: CreateTrialLessonCommand): Promise<any> {
      const lesson = this.lessons.create(command.createLessonDto);
      lesson.duration = LESSON_DURATION.MIN;
      lesson.lesson_type = LESSON_TYPES.TRIAL;
      lesson.status = LESSON_STATUS.PLANNED;
 

      const mentor = await this.queryBus.execute(new GetMentorProfileQuery(command.createLessonDto.mentorId));
      const students = await this.studentProfileRepository.find({where: {userId: In(command.createLessonDto.studentIds)}});
      const date = command.createLessonDto.date;
      const start = command.createLessonDto.start_time;
      if (!date || !start) {
        throw new BadRequestException('date and start_time are required');
      }

      // console.log('mentpor',mentor);
      const end_time = addMinutesToTime(start, lesson.duration);
      const startDateTime = formatDateToISO(date, start);
      const endDateTime = formatDateToISO(date, end_time);

      // // Строим запрос на пересечения
      let qb = this.lessons
        .createQueryBuilder('lesson')
        .leftJoin('lesson.students', 'student')
        .where(
          '(lesson.mentorId = :mentorId OR student.id IN (:...studentIds))',
          { mentorId: mentor.id, studentIds: students.map(student => student.id) },
        )
        .andWhere('lesson.date = :date', { date })
        .andWhere(
          ':start < lesson.end_time AND :end > lesson.start_time',
          { start, end: end_time },
        );

      const overlappingLessons = await qb.getMany();

      if (overlappingLessons.length > 0) {
        throw new ConflictException('Time slot is not available for mentor or students');
      }


      // const overlappingLessons = await qb.getMany();

      // if (overlappingLessons.length > 0) {
      //   throw new ConflictException('Time slot is not available for mentor or students');
      // }

      // // Проверяем вхождение в доступность ментора
      const availability = await this.availabilityRepo.find({
        where: { mentorProfileId: mentor.id },
      });
      const fitsAvailability = availability.some((slot) => {
        // Теперь slot.start и slot.end уже в ISO формате (Date объекты)
        const slotStart = new Date(`${slot.date}T${slot.start}`);
        const slotEnd = new Date(`${slot.date}T${slot.end}`);
        return slotStart.getTime() <= startDateTime.getTime() && slotEnd.getTime() >= endDateTime.getTime();
      });
      if (!fitsAvailability) {
        throw new ConflictException('Lesson is outside mentor availability');
      }

      // console.log('students', students)
      const createLesson = await this.lessons.manager.transaction(async (transactionalEntityManager) => {
        const foundSlot = await this.availabilityRepo.findOne({where: {
          mentorProfileId: mentor.id,
          start: LessThanOrEqual(lesson.start_time),
          end: MoreThanOrEqual(end_time),
          date: Equal(date)
        }})

        console.log('foundSlot', foundSlot);
 
        // Выполняем операции в транзакции
        const beforeSlot = this.availabilityRepo.create({
          mentorProfileId: mentor.id,
          date: foundSlot.date, 
          start: foundSlot.start,
          end: lesson.start_time, // Исправляем end на start_time урока
        });

        const afterSlot = this.availabilityRepo.create({
          mentorProfileId: mentor.id,
          date: foundSlot.date,
          start: end_time, // Исправляем start на end_time урока
          end: foundSlot.end,
        });

        // Сохраняем новые слоты
        if (foundSlot.start !== lesson.start_time) {
          await transactionalEntityManager.save(MentorAvailability, beforeSlot);
        }
        if (foundSlot.end !== end_time) {
          await transactionalEntityManager.save(MentorAvailability, afterSlot);
        }
        console.log('beforeSlot', beforeSlot);
        console.log('afterSlot', afterSlot);
        
        // Удаляем старый слот
        await transactionalEntityManager.delete(MentorAvailability, { id: foundSlot.id });

        console.log('delete',foundSlot)
        // Не изменяем цену и статус здесь
        lesson.date = date;
        lesson.start_time = start;
        lesson.end_time = end_time;
        lesson.students = students;
        lesson.mentorId = mentor.id
        lesson.notes = command.createLessonDto.notes;
        lesson.status = LESSON_STATUS.PLANNED

        return transactionalEntityManager.save(Lesson, lesson);
      });


      
      this.eventBus.publish(new LessonCompleteEvent([mentor.userId, ...command.createLessonDto.studentIds]));

      const inputs = [
        {component: 'input', required: true, name: 'name'},
        {component: 'input', required: true, name: 'email'},
        {component: 'input', required: true, name: 'inn'},
        {component: 'select', required: true, name: 'works'},
        {component: 'input', required: true, name: 'documents'},
        {component: 'textarea', required: true, name: 'message'},
      ]

      return createLesson;
    }
}
