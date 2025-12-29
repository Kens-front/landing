import { PartialType } from '@nestjs/mapped-types';
import { CreateLessonSlotDto } from './create-lesson-slot.dto';
import { LessonSlotStatus } from '../types';
import { IsOptional } from 'class-validator';

export enum LESSON_STATUS_CHANGE_REASON {
    COMPLETED_SUCCESSFULLY = 'completed_successfully',
    STUDENT_NO_SHOW = 'student_no_show',
    MENTOR_NO_SHOW = 'mentor_no_show',
    MENTOR_LATE = 'mentor_late',
  }


export class UpdateLessonSlotDto extends PartialType(CreateLessonSlotDto) {
    id: number

    @IsOptional()
    status?: LessonSlotStatus

    @IsOptional()
    reason?: LESSON_STATUS_CHANGE_REASON
 
}
