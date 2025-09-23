import { IsNumber, IsOptional, IsDateString, IsISO8601, IsString, IsArray, IsDate } from "class-validator";

export class SetLessonDto {
    @IsOptional()
    @IsDate()
    start_time?: Date

    @IsArray()
    studentIds: number []

    @IsNumber()
    mentorId: number
}
