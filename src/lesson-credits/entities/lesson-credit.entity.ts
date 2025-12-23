import { Lesson } from "src/lesson/entities/lesson.entity";
import { Payment } from "src/payment/entities/payment.entity";
import { User } from "src/user/entities/user.entity";
import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn } from "typeorm";
import { LessonSlotStatus } from "../types";

@Entity('lesson_credits')
export class LessonCredit {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => User, user => user.lessonCredits)
    @JoinColumn({ name: 'userId' })
    user: User;

    @Column()
    userId: number

    @Column({
        type: 'enum',
        enum: LessonSlotStatus,
        default: LessonSlotStatus.AVAILABLE
    })
    status: LessonSlotStatus

    @Column({ nullable: true })
    expiresAt: Date;

    @OneToMany(() => Lesson, lesson => lesson.lessonCredit)
    lessons: Lesson[];

    @ManyToOne(() => Payment, payment => payment.lessonCredits)
    @JoinColumn({ name: 'paymentId' })
    payment: Payment;
}
