import { Module } from '@nestjs/common';
import { LessonCreditsService } from './lesson-credits.service';
import { LessonCreditsController } from './lesson-credits.controller';
import { CreateLessonCreditHandler } from './handlers/create-lesson-credit.handler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LessonCredit } from './entities/lesson-credit.entity';
import { GetLessonCreditsHandler } from './handlers/get-lesson-credits.handler';


const handlers = [
  CreateLessonCreditHandler,
  GetLessonCreditsHandler
]
@Module({
  imports: [TypeOrmModule.forFeature([LessonCredit])],
  controllers: [LessonCreditsController],
  providers: [LessonCreditsService, ...handlers],
})
export class LessonCreditsModule {}
