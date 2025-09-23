import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { MentorProfile } from 'src/mentor_profile/entities/mentor_profile.entity';
import { DayOfWeek } from '../types';

@Entity('mentor_availability')
export class MentorAvailability {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => MentorProfile, (mentorDetails) => mentorDetails.availability_slots)
  mentor_profile: MentorProfile;

  @Column({ type: 'timestamp', nullable: true })
  start: Date;

  @Column({ type: 'timestamp', nullable: true })
  end: Date;

  @Column()
  mentorProfileId: number

  // @Column({type: 'enum', enum: DayOfWeek})
  // dayOfWeek: DayOfWeek


}