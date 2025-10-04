import { Lesson } from "src/lesson/entities/lesson.entity";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { Column, Entity, ManyToOne, OneToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity({name: 'mentor-payout'})
export class MentorPayout {
    @PrimaryGeneratedColumn()
    id: number

    @ManyToOne(() => MentorProfile, (mentor) => mentor.payouts)
    mentor: MentorProfile

    @OneToOne(() => Lesson, (lesson) => lesson.payout)
    lesson: Lesson

    @Column()
    amount: number

    @Column()
    mentorId: number

    @Column()
    lessonId: number
}
