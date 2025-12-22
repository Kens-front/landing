import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { CreateLessonCommand } from "../commands/create-lesson.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Lesson, LESSON_STATUS, LESSON_TYPES } from "../entities/lesson.entity";
import { Equal, In, LessThanOrEqual, MoreThanOrEqual, Repository } from "typeorm";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { MentorAvailability } from "src/mentor-availability/entities/mentor-availability.entity";
import { BadRequestException, NotFoundException, ConflictException } from "@nestjs/common";
import { addMinutesToTime, formatDateToISO } from "src/common";
import { LESSON_DURATION } from "src/payment/types";

@CommandHandler(CreateLessonCommand)
export class CreateLessonHandler implements ICommandHandler<CreateLessonCommand> {
    constructor(
        @InjectRepository(Lesson) private readonly lessonRepo: Repository<Lesson>,
        @InjectRepository(StudentProfile) private readonly studentRepo: Repository<StudentProfile>,
        @InjectRepository(MentorProfile) private readonly mentorRepo: Repository<MentorProfile>,
        @InjectRepository(MentorAvailability) private readonly availabilityRepo: Repository<MentorAvailability>,
    ) {}

    async execute(command: CreateLessonCommand): Promise<Lesson> {
        const {kind, mentorId, studentIds, date, start_time, duration } =
            command.createLessonDto;

        let lesson = null;

        if (kind === 'trial') {
            lesson = this.lessonRepo.create(command.createLessonDto);
            lesson.duration = LESSON_DURATION.MIN;
            lesson.lessonType = LESSON_TYPES.TRIAL;
            lesson.status = LESSON_STATUS.AVAILABLE;
        } else {
            lesson = await this.lessonRepo.findOne({where: {students: {userId: In(command.createLessonDto.studentIds)}, status: LESSON_STATUS.AVAILABLE}});
        }
        // -------------------------------------------
        // 1. Найти занятие по ID
        // -------------------------------------------

        if (!lesson) {
            throw new NotFoundException("Lesson not found");
        }

        if (lesson.status !== LESSON_STATUS.AVAILABLE) {
            throw new ConflictException("Lesson is not available for scheduling");
        }

        // -------------------------------------------
        // 2. Проверить студентов
        // -------------------------------------------
        const students = await this.studentRepo.find({
            where: { userId: In(studentIds) }
        });

        if (students.length !== studentIds.length) {
            throw new NotFoundException("Some students do not exist");
        }

        // Проверить, что lesson действительно принадлежит этим студентам (если нужно)
        // const lessonStudentIds = lesson.students.map(s => s.userId);
        
        // for (const id of studentIds) {
        //     if (!lessonStudentIds.includes(id)) {
        //         throw new ConflictException(
        //             `Student ${id} is not attached to this lesson`
        //         );
        //     }
        // }

        // -------------------------------------------
        // 3. Проверить ментора
        // -------------------------------------------
        const mentor = await this.mentorRepo.findOne({ where: { userId: mentorId } });

        if (!mentor) {
            throw new NotFoundException("Mentor not found");
        }

        // -------------------------------------------
        // 4. Вычислить время окончания
        // -------------------------------------------
        const end_time = addMinutesToTime(start_time, lesson.duration);
        const startDateTime = formatDateToISO(date, start_time);
        const endDateTime = formatDateToISO(date, end_time);

        // -------------------------------------------
        // 5. Проверка пересечения у ментора
        // -------------------------------------------
        const mentorOverlaps = await this.lessonRepo.createQueryBuilder("l")
            .where("l.mentorId = :mentorId", { mentorId: mentor.id })
            .andWhere("l.date = :date", { date })
            .andWhere("l.id != :id", { id: lesson.id })
            .andWhere(":start < l.end_time AND :end > l.start_time", {
                start: start_time,
                end: end_time
            })
            .getCount();

        if (mentorOverlaps > 0) {
            throw new BadRequestException("Mentor has conflicting lessons");
        }

        // -------------------------------------------
        // 6. Проверка пересечения у студентов
        // -------------------------------------------
        const studentIdsInternal = students.map(s => s.id);

        const studentOverlaps = await this.lessonRepo.createQueryBuilder("lesson")
            .leftJoin("lesson.students", "student")
            .where("student.id IN (:...ids)", { ids: studentIdsInternal })
            .andWhere("lesson.date = :date", { date })
            .andWhere("lesson.id != :id", { id: lesson.id })
            .andWhere(":start < lesson.end_time AND :end > lesson.start_time", {
                start: start_time,
                end: end_time
            })
            .getCount();

        if (studentOverlaps > 0) {
            throw new BadRequestException("Student has conflicting lessons");
        }

        
        const availability = await this.availabilityRepo.find({
            where: { mentorProfileId: mentor.id, date },
        });

        const fitsAvailability = availability.some((slot) => {
            const slotStart = new Date(`${slot.date}T${slot.start}`);
            const slotEnd = new Date(`${slot.date}T${slot.end}`);
            return slotStart.getTime() <= startDateTime.getTime() && slotEnd.getTime() >= endDateTime.getTime();
        });
        if (!fitsAvailability) {
            throw new ConflictException('Lesson is outside mentor availability');
        }

        
      const createdLesson = await this.lessonRepo.manager.transaction(async (transactionalEntityManager) => {
        const foundSlot = await this.availabilityRepo.findOne({
          where: {
            mentorProfileId: mentor.id,
            start: LessThanOrEqual(start_time),
            end: MoreThanOrEqual(end_time),
            date: Equal(date),
          },
        });

        if (!foundSlot) {
          throw new NotFoundException('Availability slot not found for mentor');
        }

        const beforeSlot = this.availabilityRepo.create({
          mentorProfileId: mentor.id,
          date: foundSlot.date,
          start: foundSlot.start,
          end: lesson.start_time,
        });

        const afterSlot = this.availabilityRepo.create({
          mentorProfileId: mentor.id,
          date: foundSlot.date,
          start: end_time,
          end: foundSlot.end,
        });

        if (foundSlot.start.slice(0,5) !== lesson.start_time) {
          await transactionalEntityManager.save(MentorAvailability, beforeSlot);
        }
        if (foundSlot.end.slice(0,5) !== end_time) {
          await transactionalEntityManager.save(MentorAvailability, afterSlot);
        }

        await transactionalEntityManager.delete(MentorAvailability, { id: foundSlot.id });

        lesson.date = date;
        lesson.start_time = start_time;
        lesson.end_time = end_time;
        lesson.students = students;
        lesson.mentor = mentor;
        lesson.notes = command.createLessonDto.notes;
        lesson.status = LESSON_STATUS.PLANNED;

        return transactionalEntityManager.save(Lesson, lesson);
      });
        // -------------------------------------------
        // 7. Обновление занятия
 

        return createdLesson
    }
}
