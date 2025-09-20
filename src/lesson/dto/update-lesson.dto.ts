import { PartialType } from '@nestjs/mapped-types';
import { CreateLessonDto } from './create-lesson.dto';
import { IsNumber, IsOptional } from 'class-validator';

export class UpdateLessonDto extends PartialType(CreateLessonDto) {

    @IsOptional()
    @IsNumber()
    id: number

    @IsOptional()
    @IsNumber()
    mentorId: number

    @IsOptional()
    status: string

    @IsOptional()
    studentIds: number[]
}
