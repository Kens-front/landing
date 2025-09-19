import { IsNumber, IsOptional, IsDateString } from "class-validator";
import { LESSON_DURATION } from "src/payment/types";

export class CreateLessonDto {
    @IsOptional()
    @IsDateString()
    start_time?: Date

    @IsNumber()
    duration: LESSON_DURATION

    @IsOptional()
    @IsDateString()
    end_time?: Date

    @IsNumber()
    price: number

    @IsOptional()
    @IsNumber()
    fine_percent?: number

    @IsOptional()
    notes?: string

    @IsNumber()
    studentId: number

    @IsNumber()
    mentorId: number

    @IsNumber()
    paymentId: number
}
