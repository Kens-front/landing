import { RegisterUserDto } from "../dto/register-user.dto";
import { CreateStudentDto } from "src/student/dto/create-student.dto";
import { CreateAdminDto } from "src/admin/dto/create-admin.dto";
import { User } from "src/user/entities/user.entity";

export type TExtendedUserData =
  | (RegisterUserDto & CreateAdminDto)
  | (RegisterUserDto & CreateStudentDto);

export interface ILoginData {
  login: string
  password: string
}

export interface ILoginResponse {
  token: string
  user: User
}