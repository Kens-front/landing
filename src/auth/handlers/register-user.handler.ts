import { CommandBus, CommandHandler, ICommandBus, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { RegisterUserCommand } from "../commands/register-user.command";
import { USER_PARAMS } from "../constants";
import { GetUserBy } from "../../user/queries/get-user-by.query";
 
import { HttpException } from "@nestjs/common";
import * as bcrypt from 'bcrypt' 
import { CreateMentorProfileCommand } from "src/mentor_profile/commands/create-mentor-profile.command";
import { CreateStudentProfileCommand } from "src/student_profile/commands/create-student-profile.command";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "src/user/entities/user.entity";
import { EntityManager, Repository } from "typeorm";
import { RoleList } from "src/user/types";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { CreateStudentProfileDto } from "src/student_profile/dto/create-student_profile.dto";
import { CreateMentorProfileDto } from "src/mentor_profile/dto/create-mentor_profile.dto";
import { CreateAdminCommand } from "src/admin/commands/create-admin.command";
import { CreateAdminDto } from "src/admin/dto/create-admin.dto";
// Тип для PROFILES

type Profile = CreateMentorProfileCommand | CreateStudentProfileCommand | CreateAdminCommand
type ProfileDto = CreateStudentProfileDto | CreateMentorProfileDto | CreateAdminDto
type ProfileCommandCreator = (data: ProfileDto) => Profile;

export type RegisterUserResponse = User & (MentorProfile | StudentProfile);


 
const PROFILES: Partial<Record<RoleList, ProfileCommandCreator>> = {
    [RoleList.MENTOR]: (mentorDto: CreateMentorProfileDto) => new CreateMentorProfileCommand(mentorDto),
    [RoleList.STUDENT]: (studentData: CreateStudentProfileDto) => new CreateStudentProfileCommand(studentData),
    [RoleList.ADMIN]: () => new CreateAdminCommand(),
};

const PROFILES_DATA: Partial<Record<RoleList, (dto: ProfileDto) => ProfileDto>> = {
    [RoleList.MENTOR]: (mentorDto: CreateMentorProfileDto) => {
        const {userId, learn_directions} = mentorDto;
        return {
            userId,
            learn_directions,
        }
    },
    [RoleList.STUDENT]: (studentData: CreateStudentProfileDto) => {
        const {userId, learn_direction} = studentData;
        return {
            userId,
            learn_direction,
        }
    },
    [RoleList.ADMIN]: (adminDto: CreateAdminDto) => adminDto
};

@CommandHandler(RegisterUserCommand)
export class RegisterUserHandler implements ICommandHandler<RegisterUserCommand> {
    constructor(
        @InjectRepository(User) private readonly user: Repository<User>,
        private commandBus: CommandBus,
        private queryBus: QueryBus,
        private readonly entityManage: EntityManager,
    ) {}

    
    async execute(command: RegisterUserCommand): Promise<User> {
        
        const candidate = await this.queryBus.execute(new GetUserBy(USER_PARAMS.LOGIN, command.user.login));

        if (candidate) {
            throw new HttpException('Уже занятно', 400);
        }

        const hashPassword = await bcrypt.hash(command.user.password, 10);

        const user = this.user.create({...command.user, password: hashPassword});

 
        const savedUser = await this.user.save(user);

   
        const profileCommand: ProfileCommandCreator = PROFILES[user.role];
        
        console.log('savedUser', savedUser);
        const profile = await this.commandBus.execute<Profile, MentorProfile | StudentProfile>(profileCommand(PROFILES_DATA[savedUser.role](
            {
                userId: savedUser.id,
                learn_direction: command.user.learn_direction,
                learn_directions: command.user.learn_directions
            }
        )))

        return {
            ...user,
            ...profile,
        }
    }
}