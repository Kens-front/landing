import { CommandHandler, ICommandHandler, QueryBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In,  Not } from 'typeorm';
import { ConflictException, HttpException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { UpdateLessonCommand } from '../commands/update-lesson.command';
import { Lesson, LESSON_STATUS } from '../entities/lesson.entity';
import { StudentProfile } from 'src/student_profile/entities/student_profile.entity';
import { GetMentorProfileQuery } from 'src/mentor_profile/queries/get-mentor-profile.query';
import { MentorProfile } from 'src/mentor_profile/entities/mentor_profile.entity';
import { MentorAvailability } from 'src/mentor-availability/entities/mentor-availability.entity';
import { addMinutesToTime, formatDateToISO, parseISOToDate } from 'src/common';
// Функция для форматирования даты в ISO 8601


@CommandHandler(UpdateLessonCommand)
export class UpdateLessonHandler implements ICommandHandler<UpdateLessonCommand> {
  constructor(
    @InjectRepository(Lesson)
    private readonly lessonRepository: Repository<Lesson>,
    @InjectRepository(StudentProfile)
    private readonly studentProfileRepository: Repository<StudentProfile>,
    @InjectRepository(MentorProfile)
    private readonly mentorProfile: Repository<MentorProfile>,
    private readonly queryBus: QueryBus,
    @InjectRepository(MentorAvailability) private availabilityRepo: Repository<MentorAvailability>
  ) {}

  async execute(command: UpdateLessonCommand): Promise<Lesson> {
    const { updateLessonDto } = command;
    const { date, start_time, mentorId, studentIds, price, status } = updateLessonDto as any;

    // Валидация входных данных
    if (!date || !start_time || !mentorId || !studentIds?.length) {
      throw new BadRequestException('Missing required fields');
    }

    // Находим запланированное занятие
    const lesson = await this.lessonRepository
      .createQueryBuilder('lesson')
      .leftJoinAndSelect('lesson.students', 'student')
      .where('lesson.status = :status', { status: LESSON_STATUS.PLANNED })
      .andWhere('student.userId IN (:...studentIds)', { studentIds })
      .getOne();

    if (!lesson) {
      throw new HttpException('No planned lesson found for the provided students', 404);
    }

        // Форматируем дату и время
    if (price !== undefined || status !== undefined) {
      throw new ForbiddenException('Cannot edit price or status via update');
    }

    const start = start_time;
    const end_time = addMinutesToTime(start, lesson.duration);
    const startDateTime = formatDateToISO(date, start);
    const endDateTime = formatDateToISO(date, end_time);

    // Проверка корректности времени
    if (endDateTime <= startDateTime) {
        throw new ConflictException('End time must be after start time');
    }

    // Проверяем ментора
    const mentor = await this.queryBus.execute<GetMentorProfileQuery, MentorProfile | null>(new GetMentorProfileQuery(mentorId));
    if (!mentor) {
      throw new HttpException('Mentor not found', 404);
    }

    // Проверяем студентов
    const students = await this.studentProfileRepository.find({
      where: { userId: In(studentIds) },
    });
    if (students.length !== studentIds.length) {
      throw new HttpException('One or more students not found', 404);
    }

    const mentorOverlaps = await this.lessonRepository.createQueryBuilder('l')
      .where('l.mentorId = :mentorId', { mentorId: mentor.id })
      .andWhere('l.date = :date', { date })
      .andWhere('l.id != :id', { id: lesson.id })
      .andWhere(':start < l.end_time AND :end > l.start_time', { start, end: end_time })
      .getMany();

      console.log('mentorOverlaps',mentorOverlaps)
    if (mentorOverlaps.length > 0) {
      throw new BadRequestException('Пересечение с другими занятиями ментора');
    }

    const studentOverlaps = await this.lessonRepository
      .createQueryBuilder('lesson')
      .leftJoin('lesson.students', 'student')
      .where('student.id IN (:...ids)', { ids: studentIds })
      .andWhere('lesson.date = :date', { date })
      .andWhere('lesson.id != :id', { id: lesson.id })
      .andWhere(':start < lesson.end_time AND :end > lesson.start_time', { start, end: end_time })
      .getMany();
    if (studentOverlaps.length > 0) {
      throw new BadRequestException('Пересечение с другими занятиями студента');
    }



    // Обновляем занятие в транзакции
    return this.lessonRepository.manager.transaction(async (transactionalEntityManager) => {
      lesson.date = date;
      lesson.start_time = start;
      lesson.end_time = end_time;
      lesson.students = students;
      lesson.mentor = mentor;
      // статус и price не меняем здесь

      return transactionalEntityManager.save(Lesson, lesson);
    });
  }
}