import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { LESSON_DURATION, PAYMENT_STATUS } from "../types";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { Lesson } from "src/lesson/entities/lesson.entity";

@Entity({name: 'payments'})
export class Payment {
    @PrimaryGeneratedColumn()
    id: number

    @Column({type: 'float'})
    total_sum: number

    @Column()
    lessons_count: number

    @Column({type: 'enum', enum: LESSON_DURATION, default: LESSON_DURATION.MIN})
    lesson_duration: LESSON_DURATION

    @Column({type: 'timestamp', default: () => 'CURRENT_TIMESTAMP'})
    payment_date: Date

    @Column({type: 'enum', enum: PAYMENT_STATUS, default: PAYMENT_STATUS.PENDING})
    status: PAYMENT_STATUS

    @ManyToOne(() => StudentProfile, (student) => student.payments)
    @JoinColumn()
    student: StudentProfile

    @OneToMany(() => Lesson, (lesson) => lesson.payment)
    lessons: Lesson []

}
