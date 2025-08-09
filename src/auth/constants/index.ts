import { CreateAdminCommand } from "src/admin/commands/create-admin.command";
import { Role } from "src/user/types";
import { RegisterUserDto } from "../dto/register-user.dto";
import { AnyUserDto, RegisterUserCommand } from "../commands/register-user.command";

type UserCommandFactory = (user: AnyUserDto) => any;

export enum USER_PARAMS {
    EMAIL = 'email'
}

export const USER_CREATE_COMMANDS: Record<Role, UserCommandFactory> = {
    admin: (user) => new CreateAdminCommand(user),
    mentor: (user) => new CreateAdminCommand(user),
    student: (user) => new CreateAdminCommand(user),
    // mentor: (user) => new CreateMentorCommand(user),
    // student: (user) => new CreateStudentCommand(user),
  };