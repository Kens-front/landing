import { MentorPayout } from "src/mentor-payout/entities/mentor-payout.entity";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { Payment } from "src/payment/entities/payment.entity";
import { LESSON_DURATION } from "src/payment/types";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { Column, Entity, JoinColumn, ManyToMany, ManyToOne, OneToOne, PrimaryGeneratedColumn } from "typeorm";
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

    @Column({type: 'enum', enum: LESSON_DURATION, default: LESSON_DURATION.MIN})
    duration: LESSON_DURATION

    @Column({default: LESSON_STATUS.AVAILABLE, nullable: true})
    status: string

    @Column({type: 'enum', enum: LESSON_TYPES, default: LESSON_TYPES.BASE})
    lesson_type: LESSON_TYPES

    @Column({type: 'enum', enum: LESSON_PAYOUTS, default: LESSON_PAYOUTS.PENDING})
    lesson_payout: LESSON_PAYOUTS

    @Column({default: 0})
    price: number

    @Column({ default: 0 })
    mentorPayout: number

    @Column({default: 0})
    fine_percent: number

    
    @Column({nullable: true})
    lesson_link: string | null

    
    @Column({nullable: true})
    record_link: string | null

    @Column({type: 'text', nullable: true})
    notes: string

    @ManyToMany(() => StudentProfile, (student) => student.lessons)
    students: StudentProfile []

    @ManyToOne(() => MentorProfile, (mentor) => mentor.lessons)
    mentor: MentorProfile
    
    @ManyToOne(() => Payment, (payment) => payment.lessons)
    @JoinColumn()
    payment: Payment

    @Column({nullable: true})
    mentorId: number

    @Column({default: 5, nullable: true})
    rating: number

    @OneToOne(() => MentorPayout, (payout) => payout.lesson)
    @JoinColumn()
    payout: MentorPayout

 

}
