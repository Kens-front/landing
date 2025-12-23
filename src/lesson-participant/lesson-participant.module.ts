import { Module } from '@nestjs/common';
import { LessonParticipantService } from './lesson-participant.service';
import { LessonParticipantController } from './lesson-participant.controller';

@Module({
  controllers: [LessonParticipantController],
  providers: [LessonParticipantService],
})
export class LessonParticipantModule {}
