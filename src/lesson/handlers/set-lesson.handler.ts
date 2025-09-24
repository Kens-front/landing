import { CommandHandler, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { SetLessonCommand } from "../commands/set-lesson.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Lesson, LESSON_STATUS, LESSON_TYPES } from "../entities/lesson.entity";
import { In, Repository } from "typeorm";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { ConflictException, HttpException, BadRequestException } from "@nestjs/common";
import { GetMentorProfileQuery } from "src/mentor_profile/queries/get-mentor-profile.query";
import { LESSON_DURATION } from "src/payment/types";
import { MentorAvailability } from "src/mentor-availability/entities/mentor-availability.entity";
import { addMinutesToTime, formatDateToISO, parseISOToDate } from "src/common";

@CommandHandler(SetLessonCommand)
export class SetLessonHandler implements ICommandHandler<SetLessonCommand> {
    constructor(
        @InjectRepository(Lesson) private readonly lessons: Repository<Lesson>,
        @InjectRepository(StudentProfile)
        private readonly studentProfileRepository: Repository<StudentProfile>,
        private queryBus: QueryBus,
        @InjectRepository(MentorAvailability) private readonly availabilityRepo: Repository<MentorAvailability>,
    ){}

    async execute(command: SetLessonCommand): Promise<any> {
      let lesson = await this.findLesson(command);

      if (!lesson) {
          throw new HttpException('not found lesson', 404);
      }

      const mentor = await this.queryBus.execute(new GetMentorProfileQuery(command.setLEssonDto.mentorId));
      const students = await this.studentProfileRepository.find({where: {userId: In(command.setLEssonDto.studentIds)}});
      const date = command.setLEssonDto.date;
      const start = command.setLEssonDto.start_time;
      if (!date || !start) {
        throw new BadRequestException('date and start_time are required');
      }

      const end_time = addMinutesToTime(start, lesson.duration);
      const startDateTime = formatDateToISO(date, start);
      const endDateTime = formatDateToISO(date, end_time);

      // Строим запрос на пересечения
      let qb = this.lessons
        .createQueryBuilder('lesson')
        .leftJoin('lesson.students', 'student')
        .where(
          '(lesson.mentorId = :mentorId OR student.userId IN (:...studentIds))',
          { mentorId: command.setLEssonDto.mentorId, studentIds: command.setLEssonDto.studentIds },
        )
        .andWhere('lesson.date = :date', { date })
        .andWhere(
          ':start < lesson.end_time AND :end > lesson.start_time',
          { start, end: end_time },
        );

      // Исключаем текущий урок ТОЛЬКО если он уже существует (имеет ID)
      if (lesson.id) {
        qb = qb.andWhere('lesson.id != :lessonId', { lessonId: lesson.id });
      }

      const overlappingLessons = await qb.getMany();

      console.log('overlappingLessons', overlappingLessons);

      if (overlappingLessons.length > 0) {
        throw new ConflictException('Time slot is not available for mentor or students');
      }

      // Проверяем вхождение в доступность ментора
      const availability = await this.availabilityRepo.find({
        where: { mentorProfileId: mentor.id },
      });
      const fitsAvailability = availability.some((slot) => {
        // Теперь slot.start и slot.end уже в ISO формате (Date объекты)
        const slotStart = slot.start;
        const slotEnd = slot.end;
        return slotStart.getTime() <= startDateTime.getTime() && slotEnd.getTime() >= endDateTime.getTime();
      });
      if (!fitsAvailability) {
        throw new ConflictException('Lesson is outside mentor availability');
      }

      return this.lessons.manager.transaction(async (transactionalEntityManager) => {
        // Не изменяем цену и статус здесь
        lesson.date = date;
        lesson.start_time = start;
        lesson.end_time = end_time;
        lesson.students = students;
        lesson.mentor = mentor;
  
        return transactionalEntityManager.save(Lesson, lesson);
      });
    }

    private async findLesson(command: SetLessonCommand) {
      let lesson;

      if (command.setLEssonDto.lesson_type === LESSON_TYPES.TRIAL) {
        lesson = this.lessons.create(command.setLEssonDto);
        lesson.duration = LESSON_DURATION.MIN;
        lesson.lesson_type = LESSON_TYPES.TRIAL;
        lesson.status = LESSON_STATUS.PLANNED;
      } else if (command.setLEssonDto.id) {
        lesson = await this.lessons.findOne({where: { id: command.setLEssonDto.id }});
      } else {
        lesson = await this.lessons.findOne({where: {students: {userId: In(command.setLEssonDto.studentIds)}, status: LESSON_STATUS.PLANNED}});
      }

      return lesson;
    }
}