import { Role } from "../types"

export class CreateUserDto {
    first_name: string

    last_name: string

    email: string

    phone: string

    role: Role

    login: string
    
    password: string
}
