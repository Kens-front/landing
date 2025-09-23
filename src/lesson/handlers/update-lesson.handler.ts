import { CommandHandler, ICommandHandler, QueryBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In,  LessThan, MoreThan, Not, EntityManager } from 'typeorm';
import { ConflictException, HttpException, BadRequestException } from '@nestjs/common';
import { UpdateLessonCommand } from '../commands/update-lesson.command';
import { Lesson, LESSON_STATUS } from '../entities/lesson.entity';
import { StudentProfile } from 'src/student_profile/entities/student_profile.entity';
import { GetMentorProfileQuery } from 'src/mentor_profile/queries/get-mentor-profile.query';
import { MentorProfile } from 'src/mentor_profile/entities/mentor_profile.entity';
import { MentorAvailability } from 'src/mentor-availability/entities/mentor-availability.entity';
import { formatDateToISO, mergeIntervals } from 'src/common';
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
    const { date, start_time, mentorId, studentIds } = updateLessonDto;

    // Валидация входных данных
    if (!date || !start_time || !mentorId || !studentIds?.length) {
      throw new BadRequestException('Missing required fields');
    }

    // Находим запланированное занятие
    const lesson = await this.lessonRepository
      .createQueryBuilder('lesson')
      .leftJoinAndSelect('lesson.students', 'student')
      .where('lesson.status = :status', { status: LESSON_STATUS.PLANNED })
      .andWhere('student.id IN (:...studentIds)', { studentIds })
      .getOne();

    if (!lesson) {
      throw new HttpException('No planned lesson found for the provided students', 404);
    }

        // Форматируем дату и время
    const start = formatDateToISO(date, start_time);
    const end = new Date(start);
    end.setMinutes(end.getMinutes() + lesson.duration);

    // Проверка корректности времени
    if (end <= start) {
        throw new ConflictException('End time must be after start time');
    }

    // Проверяем ментора
    const mentor = await this.queryBus.execute<GetMentorProfileQuery, MentorProfile | null>(new GetMentorProfileQuery(mentorId));
    if (!mentor) {
      throw new HttpException('Mentor not found', 404);
    }

    // Проверяем студентов
    const students = await this.studentProfileRepository.find({
      where: { id: In(studentIds) },
    });
    if (students.length !== studentIds.length) {
      throw new HttpException('One or more students not found', 404);
    }

    const mentorOverlaps = await this.lessonRepository.find({
      where: {
        mentor: { id: mentor.id },
        start_time: LessThan(end),
        end_time: MoreThan(start),
        id: Not(lesson.id), // Исключаем текущее занятие
      },
    });
    if (mentorOverlaps.length > 0) {
      throw new BadRequestException('Пересечение с другими занятиями ментора');
    }

    const studentOverlaps = await this.lessonRepository.find({
      where: {
        students: { id: In(command.updateLessonDto.studentIds) },
        start_time: LessThan(end),
        end_time: MoreThan(start),
        id: Not(lesson.id),
      },
    });
    if (studentOverlaps.length > 0) {
      throw new BadRequestException('Пересечение с другими занятиями студента');
    }



    // Обновляем занятие в транзакции
    return this.lessonRepository.manager.transaction(async (transactionalEntityManager) => {
      lesson.start_time = start;
      lesson.end_time = end;
      lesson.students = students;
      lesson.mentor = mentor;
      lesson.status = LESSON_STATUS.INPROGRESS; // Предполагаем, что статус меняется на "запланировано"


      return transactionalEntityManager.save(Lesson, lesson);
    });
  }
}