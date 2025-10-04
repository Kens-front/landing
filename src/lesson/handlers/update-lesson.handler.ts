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
    const lesson = await this.lessonRepository
      .createQueryBuilder('lesson')
      .where('lesson.id = :id', { id: command.lessonid })
      .getOne();

    if (!lesson) {
      throw new HttpException('No planned lesson found for the provided students', 404);
    }
 
    return this.lessonRepository.manager.transaction(async (transactionalEntityManager) => {
      lesson.status = command.updateLessonDto.status;
      lesson.notes = command.updateLessonDto.notes;
      lesson.fine_percent = command.updateLessonDto.fine_percent;
      lesson.lesson_link = command.updateLessonDto.lesson_link;
      lesson.record_link = command.updateLessonDto.record_link;
      lesson.rating = command.updateLessonDto.rating;
 

      return transactionalEntityManager.save(Lesson, lesson);
    });
  }
}