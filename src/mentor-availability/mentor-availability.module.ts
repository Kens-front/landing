import { Module } from '@nestjs/common';
import { MentorAvailabilityService } from './mentor-availability.service';
import { MentorAvailabilityController } from './mentor-availability.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MentorAvailability } from './entities/mentor-availability.entity';

@Module({
  imports: [TypeOrmModule.forFeature([MentorAvailability])],
  controllers: [MentorAvailabilityController],
  providers: [MentorAvailabilityService],
})
export class MentorAvailabilityModule {}
