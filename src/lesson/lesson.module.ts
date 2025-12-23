import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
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
import { GetLessonHandler } from './handlers/get-lesson.handler';
import { GetAvailableLessonsHandler } from './handlers/get-available-lessons.handler';
import { CreateTrialLessonHandler } from './handlers/create-trial-lesson.handler';
import { LessonSubscriber } from './subscribers/lesson.subscriber';
import { MentorPayout } from 'src/mentor-payout/entities/mentor-payout.entity';
import { User } from 'src/user/entities/user.entity';
import { LessonCredit } from 'src/lesson-credits/entities/lesson-credit.entity';
import { LessonParticipant } from 'src/lesson-participant/entities/lesson-participant.entity';

const handlers = [
  CreateLessonHandler,
  CreateTrialLessonHandler,
  UpdateLessonHandler,
  GetLessonsHandler,
  SetLessonHandler,
  GetLessonHandler,
  GetAvailableLessonsHandler
];

@Module({
  imports: [TypeOrmModule.forFeature([Lesson, MentorProfile, StudentProfile, Payment, MentorAvailability, MentorPayout, User, LessonCredit, LessonParticipant]), CqrsModule],
  controllers: [LessonController],
  providers: [LessonService, LessonSubscriber, ...handlers],
})
export class LessonModule {}
