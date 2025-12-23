import { LessonCredit } from "src/lesson-credits/entities/lesson-credit.entity";
import { LessonParticipant } from "src/lesson-participant/entities/lesson-participant.entity";
import { MentorPayout } from "src/mentor-payout/entities/mentor-payout.entity";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { Payment } from "src/payment/entities/payment.entity";
import { LESSON_DURATION } from "src/payment/types";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { User } from "src/user/entities/user.entity";
import { Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn } from "typeorm";
export enum LESSON_STATUS {
    AVAILABLE = 'available',
    PLANNED = 'planned',
    COMPLETED = 'completed',
    CANCELLED = 'cancelled',
    CONSIDERATION = 'consideration'
}

export enum LESSON_PAYOUTS {
    PAID = 'paid',
    PENDING = 'pending',
    CANCELLED = 'cancelled',
}

export enum LESSON_TYPES {
    MULTIPLE = 'multiple',
    BASE = 'base',
    PREMIUM = 'premium',
    TRIAL = 'trial',
    FREE = 'free'
}

export const MENTOR_PAYOUTS = {
    base: 1200,
    premium: 1600
};

@Entity({name: 'lessons'})
export class Lesson {
  @PrimaryGeneratedColumn()
  id: number

  @Column({type: 'varchar', length: 5, nullable: true})
  start_time: string

  @Column({ type: 'varchar', length: 5, nullable: true })
  end_time: string

  @Column({type: 'varchar', length: 10, nullable: true})
  date: string

   
  @Column({
    type: 'enum',
    enum: LESSON_DURATION,
    default: LESSON_DURATION.MIN,
  })
  duration: LESSON_DURATION;

  @Column({
    type: 'enum',
    enum: LESSON_STATUS,
    default: LESSON_STATUS.AVAILABLE,
  })
  status: LESSON_STATUS;

  @Column({
    type: 'enum',
    enum: LESSON_TYPES,
    default: LESSON_TYPES.BASE,
  })
  lessonType: LESSON_TYPES;

  @Column({
    type: 'enum',
    enum: LESSON_PAYOUTS,
    default: LESSON_PAYOUTS.PENDING,
  })
  lessonPayoutStatus: LESSON_PAYOUTS;

  /** Цена занятия в копейках */
  @Column({ type: 'int', default: 0 })
  price: number;

  /** Выплата ментору в копейках */
  @Column({ type: 'int', default: 0 })
  mentorPayoutAmount: number;

  @Column({ type: 'int', default: 0 })
  finePercent: number;

  @Column({ type: 'text', nullable: true })
  lessonLink: string | null;

  @Column({ type: 'text', nullable: true })
  recordLink: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToMany(() => User, (user) => user.lessons)
  @JoinTable({
    name: 'lesson_students',
    joinColumn: { name: 'lessonId' },
    inverseJoinColumn: { name: 'userId' },
  })
  users: User[];

 

  @OneToOne(() => MentorPayout, (payout) => payout.lesson)
  payout: MentorPayout;

  @ManyToOne(() => LessonCredit, credit => credit.lessons, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'lessonCreditId' })
  lessonCredit?: LessonCredit;

  @Column({ type: 'int', nullable: true })
  rating: number | null;

  @OneToMany(() => LessonParticipant, lp => lp.lesson)
  participants: LessonParticipant []
}
