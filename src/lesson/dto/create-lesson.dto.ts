import { IsNumber, IsOptional, IsDateString, IsISO8601, IsString, IsArray } from "class-validator";
import { LESSON_DURATION } from "src/payment/types";

export class CreateLessonDto {
    @IsOptional()
    @IsString()
    start_time?: string

    @IsOptional()
    @IsString()
    date?: string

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
