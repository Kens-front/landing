import { CommandHandler, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { CreateStudentProfileCommand } from "../commands/create-student-profile.command";
import { InjectRepository } from "@nestjs/typeorm";
import { StudentProfile } from "../entities/student_profile.entity";
import { Repository } from "typeorm";
import { USER_PARAMS } from "src/auth/constants";
import { GetUserBy } from "src/user/queries/get-user-by.query";
import { User } from "src/user/entities/user.entity";
import { LearnDirection } from "src/learn_direction/entities/learn_direction.entity";





@CommandHandler(CreateStudentProfileCommand)
export class CreateStudentProfileHandler implements ICommandHandler<CreateStudentProfileCommand> {
    constructor(
        @InjectRepository(StudentProfile) private readonly student: Repository<StudentProfile>,
        @InjectRepository(LearnDirection) private readonly learnDirection: Repository<LearnDirection>,
        private queryBus: QueryBus,
    ) {}

    async execute(command: CreateStudentProfileCommand): Promise<any> {
        const stringId = command.createStudentProfileDto.userId.toString();
        const user = await this.queryBus.execute<GetUserBy, User | null>(new GetUserBy(USER_PARAMS.ID, stringId));
        const learnDirection = await this.learnDirection.findOne({where: {id: command.createStudentProfileDto.learn_direction}})
        const student = this.student.create()

        student.learn_direction = learnDirection;
        student.userId = user.id
        student.user = user
        student.fullname = `${user.first_name} ${user.last_name}`

        return this.student.save(student);
    }
}