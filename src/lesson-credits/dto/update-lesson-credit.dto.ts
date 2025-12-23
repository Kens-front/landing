import { PartialType } from '@nestjs/mapped-types';
import { CreateLessonCreditDto } from './create-lesson-credit.dto';

export class UpdateLessonCreditDto extends PartialType(CreateLessonCreditDto) {
    id: number
}
