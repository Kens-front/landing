import { CreateAdminDto } from "src/admin/dto/create-admin.dto";
import { RegisterUserDto } from "../dto/register-user.dto";
import { TExtendedUserData } from "../types";
import { CreateStudentDto } from "src/student/dto/create-student.dto";


export class CreateMentorDto {
    mentor_type?: string

    students?: number []

    learn_directions?: number []
}

type StudentUserDto = RegisterUserDto  & CreateStudentDto;
type MentorUserDto = RegisterUserDto  & CreateMentorDto;
type AdminUserDto = RegisterUserDto  & CreateAdminDto;

// Общий union тип
export type AnyUserDto = StudentUserDto & MentorUserDto & AdminUserDto;

export class RegisterUserCommand {
    constructor(public user: AnyUserDto) {}
}