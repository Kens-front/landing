import { LessonCredit } from "src/lesson-credits/entities/lesson-credit.entity";
import { Lesson } from "src/lesson/entities/lesson.entity";
import { User } from "src/user/entities/user.entity";
import { RoleList } from "src/user/types";
import { Column, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity('lesson_participants')
export class LessonParticipant {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Lesson, lesson => lesson.participants, { onDelete: 'CASCADE' })
  lesson: Lesson;

  @ManyToOne(() => User, user => user.lessonParticipations, { onDelete: 'CASCADE' })
  user: User;

  @Column({
    type: 'enum',
    enum: RoleList,
  })
  role: RoleList;

  @OneToOne(() => LessonCredit, { nullable: true })
  @JoinColumn()
  lessonCredit?: LessonCredit;

  @Column({ default: true })
  active: boolean;
}
