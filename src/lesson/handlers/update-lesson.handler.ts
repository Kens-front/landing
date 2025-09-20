import { CommandHandler, ICommandHandler, QueryBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { ConflictException, HttpException, BadRequestException } from '@nestjs/common';
import { UpdateLessonCommand } from '../commands/update-lesson.command';
import { Lesson, LESSON_STATUS } from '../entities/lesson.entity';
import { StudentProfile } from 'src/student_profile/entities/student_profile.entity';
import { GetMentorProfileQuery } from 'src/mentor_profile/queries/get-mentor-profile.query';

// Функция для форматирования даты в ISO 8601
function formatDateToISO(date: string, time: string): Date {
    // Проверка на null/undefined/пустую строку
    if (!date || !time || typeof date !== 'string' || typeof time !== 'string') {
      throw new BadRequestException('Date and time must be non-empty strings');
    }
  
    // Проверка формата YYYY.MM.DD
    if (!/^\d{4}\.\d{2}\.\d{2}$/.test(date)) {
      throw new BadRequestException('Invalid date format. Expected YYYY.MM.DD');
    }
  
    // Проверка формата HH:MM и валидности времени
    if (!/^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$/.test(time)) {
      throw new BadRequestException('Invalid time format. Expected HH:MM (00:00-23:59)');
    }
  
    // Проверка валидности даты
    const [year, month, day] = date.split('.').map(Number);
    const [hours, minutes] = time.split(':').map(Number);
    const testDate = new Date(year, month - 1, day, hours, minutes);
    if (
      isNaN(testDate.getTime()) ||
      testDate.getFullYear() !== year ||
      testDate.getMonth() + 1 !== month ||
      testDate.getDate() !== day
    ) {
      throw new BadRequestException('Invalid date or time values');
    }
  
    // Форматируем в ISO 8601
    const formattedDate = date.replace(/\./g, '-');
    const dateTimeStr = `${formattedDate}T${time}:00`;
    const result = new Date(dateTimeStr);
  
    if (isNaN(result.getTime())) {
      throw new BadRequestException('Failed to parse date or time');
    }
  
    return result;
  }

@CommandHandler(UpdateLessonCommand)
export class UpdateLessonHandler implements ICommandHandler<UpdateLessonCommand> {
  constructor(
    @InjectRepository(Lesson)
    private readonly lessonRepository: Repository<Lesson>,
    @InjectRepository(StudentProfile)
    private readonly studentProfileRepository: Repository<StudentProfile>,
    private readonly queryBus: QueryBus,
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
    const mentor = await this.queryBus.execute(new GetMentorProfileQuery(mentorId));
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

    // Проверяем пересечения по времени для ментора и студентов
    const overlappingLessons = await this.lessonRepository
      .createQueryBuilder('lesson')
      .leftJoin('lesson.students', 'student')
      .where(
        '(lesson.mentorId = :mentorId OR student.id IN (:...studentIds))',
        { mentorId, studentIds },
      )
      .andWhere('lesson.id != :lessonId', { lessonId: lesson.id }) // Исключаем текущее занятие
      .andWhere(
        ':start < lesson.end_time AND :end > lesson.start_time',
        { start, end },
      )
      .getMany();

    if (overlappingLessons.length > 0) {
      throw new ConflictException('Time slot is not available for mentor or students');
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