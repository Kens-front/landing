import { ArrayNotEmpty, IsArray, IsInt } from "class-validator";



export class ReadMessageDto {
    @IsArray()
    @ArrayNotEmpty()
    @IsInt({ each: true })
    messageIds: number []
}