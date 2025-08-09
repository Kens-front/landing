import { AnyUserDto } from "src/auth/commands/register-user.command";
import { CreateUserDto } from "../dto/create-user.dto";

export type Role = 'mentor' | 'student' | 'admin'

export interface IUser extends CreateUserDto {
    id: number
}

export interface ITokenData {
    id: number
    last_name: string
    role: Role
    email: string
}