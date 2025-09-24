import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { Payment } from "src/payment/entities/payment.entity";
import { LESSON_DURATION } from "src/payment/types";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

export enum LESSON_STATUS {
    PLANNED = 'planned',
    INPROGRESS = 'in_progress',
    COMPLETED = 'completed',
    CANCELED = 'canceled',
}

export enum LESSON_TYPES {
    BASE = 'base',
    PREMIUM = 'premium',
    TRIAL = 'trial',
    FREE = 'free'
}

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

    @Column({default: LESSON_STATUS.PLANNED, nullable: true})
    status: string

    @Column({type: 'enum', enum: LESSON_TYPES, default: LESSON_TYPES.BASE})
    lesson_type: LESSON_TYPES

    @Column({default: 0})
    price: number

    @Column({default: 0})
    fine_percent: number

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
}
