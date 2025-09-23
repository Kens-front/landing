import { IsNumber, IsOptional, IsDateString, IsISO8601, IsString, IsArray, IsEnum } from "class-validator";
import { LESSON_DURATION } from "src/payment/types";
import { LESSON_TYPES } from "../entities/lesson.entity";

export class CreateLessonDto {
    @IsOptional()
    @IsString()
    start_time?: string

    @IsOptional()
    @IsString()
    date?: string

    @IsOptional()
    @IsEnum(LESSON_TYPES)
    lesson_type?: LESSON_TYPES

    @IsNumber()
    duration: LESSON_DURATION

    @IsNumber()
    price: number

    @IsOptional()
    @IsNumber()
    fine_percent?: number

    @IsOptional()
    notes?: string

    @IsArray()
    studentIds: number []

    @IsNumber()
    mentorId: number

    @IsNumber()
    paymentId: number
}
