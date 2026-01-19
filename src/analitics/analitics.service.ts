// analytics.service.ts
import { Injectable, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, MoreThanOrEqual, Not, Repository } from 'typeorm';
import { Lesson, LESSON_STATUS } from 'src/lesson/entities/lesson.entity';
import {
  AnalyticsSummaryResponse,
  UserRole,
  AdminAnalytics,
  MentorAnalytics,
  StudentAnalytics,
} from './types';
import { LessonSlotStatus } from 'src/lesson-slots/types';
import { MentorPayout } from 'src/mentor-payout/entities/mentor-payout.entity';

type AppUser = { id: number; role: UserRole }; // подстрой под свою User entity/interface

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Lesson)
    private readonly lessonRepo: Repository<Lesson>,

    @InjectRepository(MentorPayout)
    private readonly mentorPayout: Repository<MentorPayout>,
  ) {}

  // “одна ручка”
  async getSummary(user: AppUser): Promise<AnalyticsSummaryResponse> {
    const role = user.role;

    const builders: Record<UserRole, () => Promise<AnalyticsSummaryResponse>> = {
      admin: async () => ({ role: 'admin', data: await this.buildAdminSummary() }),
      mentor: async () => ({ role: 'mentor', data: await this.buildMentorSummary(user.id) }),
      student: async () => ({ role: 'student', data: await this.buildStudentSummary(user.id) }),
    };

    const build = builders[role];
    if (!build) throw new ForbiddenException('Unknown role');

    return build();
  }

  private async buildAdminSummary(): Promise<AdminAnalytics> {
    // count() в TypeORM делает SELECT COUNT(*) — корректно и быстро.
    const currentData = new Date().toISOString().slice(0, 10)
    const [allLessonCount, allCompletedLessonCount, allCancelledLessonCount,  allPaidLessonCount, allCloserLessons, allSalaryCount ] =
      await Promise.all([
        this.lessonRepo.count(), // все занятия
        this.lessonRepo.count({ where: { status: LESSON_STATUS.COMPLETED } }), // все завершенные
        this.lessonRepo.count({ where: { status: LESSON_STATUS.CANCELLED } }),  // все отменённые
        this.lessonRepo.count({ where: {lessonSlots: {status: LessonSlotStatus.COMPLETED}}}),  // все закрытые
        this.lessonRepo.count({ where: {date: MoreThanOrEqual(currentData), status: LESSON_STATUS.PLANNED}}),  // все ближайшие
        this.mentorPayout.createQueryBuilder('payout')
          .select('SUM(payout.finalAmount) AS finalAmount')
          .getRawOne()
      ]);

    return {
      allLessonCount,
      allCompletedLessonCount,
      allCancelledLessonCount,
      allPaidLessonCount,
      allCloserLessons,
      allSalaryCount
    };
  }

  private async buildMentorSummary(mentorUserId: number): Promise<MentorAnalytics> {
    /**
     * В твоей Lesson сейчас нет явной связи "ментор".
     * Поэтому ниже — шаблон.
     *
     * Когда добавишь, например:
     * lesson.mentor: User (ManyToOne) или lesson.mentorId:number
     * — просто заменишь where.
     */
    const myCompletedLessonCount = 0;

    return { myCompletedLessonCount };
  }

  private async buildStudentSummary(studentUserId: number): Promise<StudentAnalytics> {
    /**
     * У тебя есть ManyToMany lesson.users.
     * Значит можно считать занятия студента через join.
     * Это корректно и не раздувает данные, потому что считаем COUNT.
     */
    const myCompletedLessonCount = await this.lessonRepo
      .createQueryBuilder('lesson')
      .innerJoin('lesson.participants', 'user', 'user.id = :uid', { uid: studentUserId })
      .where('lesson.status = :status', { status: LESSON_STATUS.COMPLETED })
      .getCount();

    return { myCompletedLessonCount };
  }
}
