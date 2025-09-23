import { IsNumber, IsDateString, IsEnum } from "class-validator";
import { DayOfWeek } from "../types";
export class CreateMentorAvailabilityDto {
    @IsNumber()
    mentorProfileId: number;

    @IsDateString()
    start_time: string;

    @IsDateString()
    end_time: string;

    // @IsEnum(DayOfWeek)
    // dayOfWeek: DayOfWeek
}
