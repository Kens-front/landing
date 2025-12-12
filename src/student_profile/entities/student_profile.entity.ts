import { Homework } from "src/homework/entities/homework.entity";
import { LearnDirection } from "src/learn_direction/entities/learn_direction.entity";
import { Lesson } from "src/lesson/entities/lesson.entity";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { MENTOR_TYPES } from "src/mentor_profile/types";
import { Payment } from "src/payment/entities/payment.entity";
import { User } from "src/user/entities/user.entity";
import { Column, Entity, JoinColumn, JoinTable, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn, ManyToMany } from "typeorm";


export enum STUDENT_LEVELS {
    JUNIOR = 'junior',
    MIDDLE = 'middle',
    SENIOR = 'senior',
}


@Entity({name: 'student-profile'})
export class StudentProfile {
    @PrimaryGeneratedColumn()
    id: number

    @Column({
        type: 'enum',
        enum: MENTOR_TYPES,
        default: MENTOR_TYPES.JUNIOR 
    })
    level: MENTOR_TYPES

    @Column({default: 0})
    amount_lessons: number

    @OneToOne(() => User, (user) => user.student_profile)
    user: User

    @ManyToOne(() => MentorProfile, (mentor) => mentor.students, { cascade : true})
    @JoinColumn({ name: "mentorId" }) 
    mentor: MentorProfile

    @Column({nullable: true})
    mentorId: number

    @ManyToOne(() => LearnDirection, (direction) => direction.students, {eager: true})
    @JoinColumn()
    learn_direction: LearnDirection

    @OneToMany(() => Payment, (payment) => payment.student, {eager: true})
    payments: Payment []

    @ManyToMany(() => Lesson, (lesson) => lesson.students, {eager: true})
    @JoinTable({
        name: 'lesson_students', // Уникальное имя для промежуточной таблицы
        joinColumn: { name: 'lessonId', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'studentId', referencedColumnName: 'id' },
      })
    lessons: Lesson []

    @Column()
    userId: number

    @Column({nullable: true})
    fullname: string

    @OneToMany(() => Homework, (homework) => homework.student)
    homeworks: Homework []

}
