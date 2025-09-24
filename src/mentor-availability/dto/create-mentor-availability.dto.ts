import { IsNumber, IsISO8601 } from "class-validator";
 
export class CreateMentorAvailabilityDto {
    @IsNumber()
    mentorProfileId: number;

    @IsISO8601({ strict: true })
    start: string;

    @IsISO8601({ strict: true })
    end: string;

    // @IsEnum(DayOfWeek)
    // dayOfWeek: DayOfWeek
}
