import { IsArray } from "class-validator";



export class ReadMessageDto {
    @IsArray()
    messageIds: number []
}