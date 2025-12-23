import { Injectable } from '@nestjs/common';
import { CreateLessonCreditDto } from './dto/create-lesson-credit.dto';
import { UpdateLessonCreditDto } from './dto/update-lesson-credit.dto';

@Injectable()
export class LessonCreditsService {
  create(createLessonCreditDto: CreateLessonCreditDto) {
    return 'This action adds a new lessonCredit';
  }

  findAll() {
    return `This action returns all lessonCredits`;
  }

  findOne(id: number) {
    return `This action returns a #${id} lessonCredit`;
  }

  update(id: number, updateLessonCreditDto: UpdateLessonCreditDto) {
    return `This action updates a #${id} lessonCredit`;
  }

  remove(id: number) {
    return `This action removes a #${id} lessonCredit`;
  }
}
