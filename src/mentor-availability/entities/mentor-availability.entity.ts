import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { MentorProfile } from 'src/mentor_profile/entities/mentor_profile.entity';

@Entity('mentor_availability')
export class MentorAvailability {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => MentorProfile, (mentorDetails) => mentorDetails.availability_slots)
  mentor_profiles: MentorProfile;

  @Column({ type: 'timestamp' })
  start_time: Date;

  @Column({ type: 'timestamp' })
  end_time: Date;

  @Column({ default: true })
  is_available: boolean;
}