import { IsNotEmpty } from "class-validator"

export class CreateRequestDto {
    @IsNotEmpty()
    name: string

    @IsNotEmpty()
    method: string
    
    @IsNotEmpty()
    callbackMethod: string

    @IsNotEmpty()
    text: string
}
