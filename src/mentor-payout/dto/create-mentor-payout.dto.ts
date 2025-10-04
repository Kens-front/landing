import { IsNumber } from "class-validator";

export class CreateMentorPayoutDto {
    @IsNumber()
    userId: number

    @IsNumber()
    lessonId: number
}
