import { Role } from "src/user/types"


export class RegisterUserDto {
    first_name: string

    last_name: string

    email: string

    phone: string

    role: Role

    password: string
}