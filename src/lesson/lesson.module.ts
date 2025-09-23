import { Module } from '@nestjs/common';
import { LessonService } from './lesson.service';
import { LessonController } from './lesson.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Lesson } from './entities/lesson.entity';
import { MentorProfile } from 'src/mentor_profile/entities/mentor_profile.entity';
import { StudentProfile } from 'src/student_profile/entities/student_profile.entity';
import { Payment } from 'src/payment/entities/payment.entity';
import { CreateLessonHandler } from './handlers/create-lesson.handler';
import { UpdateLessonHandler } from './handlers/update-lesson.handler';
import { GetLessonsHandler } from './handlers/get-lessons.handler';
import { MentorAvailability } from 'src/mentor-availability/entities/mentor-availability.entity';
import { SetLessonHandler } from './handlers/set-lesson.handler';

const handlers = [
  CreateLessonHandler,
  UpdateLessonHandler,
  GetLessonsHandler,
  SetLessonHandler
];

@Module({
  imports: [TypeOrmModule.forFeature([Lesson, MentorProfile, StudentProfile, Payment, MentorAvailability])],
  controllers: [LessonController],
  providers: [LessonService, ...handlers],
})
export class LessonModule {}
