import { PartialType } from '@nestjs/mapped-types';
import { CreateLessonDto } from './create-lesson.dto';
import { IsNumber, IsOptional, Matches } from 'class-validator';

export class UpdateLessonDto extends PartialType(CreateLessonDto) {


    @IsOptional()
    status: string

    
    @IsOptional()
    lesson_link: string

    
    @IsOptional()
    record_link: string

    @IsOptional()
    rating: number
    
    @IsOptional()
    notes: string
}
