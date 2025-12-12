import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from 'src/user/entities/user.entity';
import { MentorProfile } from 'src/mentor_profile/entities/mentor_profile.entity';
import { StudentProfile } from 'src/student_profile/entities/student_profile.entity';
import { Lesson } from 'src/lesson/entities/lesson.entity';
import { MentorAnalyticsDto, StudentAnalyticsDto } from './dto/create-analitic.dto';
import { RoleList } from 'src/user/types';

const LESSON_PRICE_PER_HOUR = 1300;

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    @InjectRepository(MentorProfile)
    private readonly mentorRepo: Repository<MentorProfile>,

    @InjectRepository(StudentProfile)
    private readonly studentRepo: Repository<StudentProfile>,

    @InjectRepository(Lesson)
    private readonly lessonRepo: Repository<Lesson>,
  ) {}

  private getWeekInterval() {
    const start = new Date();
    const end = new Date();
    end.setDate(start.getDate() + 7);

    return { start, end };
  }

  // ---------- МЕНТОР ----------

  async getMentorAnalytics(userId: number): Promise<MentorAnalyticsDto> {
    const user = await this.userRepo.findOne({
      where: { id: userId },
    });

    if (!user || user.role !== RoleList.MENTOR) {
      throw new NotFoundException('Пользователь не найден или не ментор');
    }

    const mentor = await this.mentorRepo.findOne({
      where: { userId: userId },
    });

    if (!mentor) {
      throw new NotFoundException('Профиль ментора не найден');
    }

    const { start, end } = this.getWeekInterval();

    // 1) Сколько занятий в ближайшую неделю для этого ментора
    const mentorLessonsNextWeek = await this.lessonRepo
      .createQueryBuilder('lesson')
      .where('lesson.mentorId = :mentorId', { mentorId: mentor.id })
      .andWhere('lesson.date BETWEEN :start AND :end', { start, end })
      .getCount();

    // 2) Потенциальная сумма заработка
    const potentialIncomeNextWeek = mentorLessonsNextWeek * LESSON_PRICE_PER_HOUR;

    // 3) Доля его занятий в общем количестве занятий всех менторов
    const totalMentorLessonsNextWeek = await this.lessonRepo
      .createQueryBuilder('lesson')
      .where('lesson.date BETWEEN :start AND :end', { start, end })
      .getCount();

    const shareOfAllMentorLessonsNextWeek =
      totalMentorLessonsNextWeek > 0
        ? mentorLessonsNextWeek / totalMentorLessonsNextWeek
        : 0;

    // 4) Средняя оценка занятий ментора (по всем его занятиям)
    const { avgRating } = await this.lessonRepo
      .createQueryBuilder('lesson')
      .select('AVG(lesson.rating)', 'avgRating')
      .where('lesson.mentorId = :mentorId', { mentorId: mentor.id })
      .andWhere('lesson.rating IS NOT NULL')
      .getRawOne<{ avgRating: string | null }>();

    const averageRating = avgRating ? Number(avgRating) : null;

    return {
      lessonsNextWeek: mentorLessonsNextWeek,
      potentialIncomeNextWeek,
      shareOfAllMentorLessonsNextWeek,
      averageRating,
    };
  }

  // ---------- СТУДЕНТ ----------

  async getStudentAnalytics(userId: number): Promise<StudentAnalyticsDto> {
    const user = await this.userRepo.findOne({
      where: { id: userId },
    });

    if (!user || user.role !== RoleList.STUDENT) {
      throw new NotFoundException('Пользователь не найден или не студент');
    }

    const student = await this.studentRepo.findOne({
      where: { userId: userId },
    });

    if (!student) {
      throw new NotFoundException('Профиль студента не найден');
    }

    const { start, end } = this.getWeekInterval();

    // 1) Сколько занятий в ближайшую неделю (конкретно у этого студента)
    // Тут считаем количество записей lesson, в которых он участвует
    const studentLessonsNextWeek = await this.lessonRepo
      .createQueryBuilder('lesson')
      .innerJoin('lesson.students', 'student', 'student.id = :studentId', {
        studentId: student.id,
      })
      .where('lesson.date BETWEEN :start AND :end', { start, end })
      .getCount();

    // 2) Доля его занятий в общем количестве занятий всех студентов
    // Тут считаем общее количество связок lesson-student за неделю
    const totalStudentLessonsNextWeek = await this.lessonRepo
      .createQueryBuilder('lesson')
      .innerJoin('lesson.students', 'student')
      .where('lesson.date BETWEEN :start AND :end', { start, end })
      .getCount();

    const shareOfAllStudentLessonsNextWeek =
      totalStudentLessonsNextWeek > 0
        ? studentLessonsNextWeek / totalStudentLessonsNextWeek
        : 0;

    // 3) Процент студентов с таким же уровнем
    const totalStudents = await this.studentRepo.count();
    const sameLevelStudents = await this.studentRepo.count({
      where: { level: student.level },
    });

    const sameLevelStudentsPercent =
      totalStudents > 0 ? (sameLevelStudents / totalStudents) * 100 : 0;

    return {
      lessonsNextWeek: studentLessonsNextWeek,
      shareOfAllStudentLessonsNextWeek,
      sameLevelStudentsPercent,
    };
  }
}
