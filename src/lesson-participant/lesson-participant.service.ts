import { Injectable } from '@nestjs/common';
import { CreateLessonParticipantDto } from './dto/create-lesson-participant.dto';
import { UpdateLessonParticipantDto } from './dto/update-lesson-participant.dto';

@Injectable()
export class LessonParticipantService {
  create(createLessonParticipantDto: CreateLessonParticipantDto) {
    return 'This action adds a new lessonParticipant';
  }

  findAll() {
    return `This action returns all lessonParticipant`;
  }

  findOne(id: number) {
    return `This action returns a #${id} lessonParticipant`;
  }

  update(id: number, updateLessonParticipantDto: UpdateLessonParticipantDto) {
    return `This action updates a #${id} lessonParticipant`;
  }

  remove(id: number) {
    return `This action removes a #${id} lessonParticipant`;
  }
}
