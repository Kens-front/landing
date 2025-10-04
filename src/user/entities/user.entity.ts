import { Column, DeleteDateColumn, Entity, JoinColumn, ManyToMany, OneToOne, PrimaryGeneratedColumn } from "typeorm";
import { RoleList, USER_STATUSES } from "../types";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { Achieve } from "src/achieve/entities/achieve.entity";


@Entity({ name: 'users' })
export class User {
    @PrimaryGeneratedColumn()
    id: number

    @Column()
    first_name: string

    @Column()
    last_name: string

    @Column()
    email: string

    @Column()
    phone: string

    @Column({
        type: 'enum',
        enum: RoleList,
    })
    role: RoleList

    @Column({ nullable: true }) 
    login: string

    @Column()
    password: string

    @Column({
        type: 'enum',
        enum: USER_STATUSES,
        default: USER_STATUSES.ACTIVE,
    })
    status: USER_STATUSES

    @DeleteDateColumn({ nullable: true })
    deletedAt: Date;

    @OneToOne(() => StudentProfile, (studentProfile) => studentProfile.user)
    @JoinColumn()
    student_profile?: StudentProfile

    @OneToOne(() => MentorProfile, (mentorProfile) => mentorProfile.user)
    @JoinColumn()
    mentor_profile?: MentorProfile

    @ManyToMany(() => Achieve, (achieve) => achieve.users)
    achieves: Achieve []
    
}
