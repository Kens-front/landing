import { CommandHandler, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { CreateMentorProfileCommand } from "../commands/create-mentor-profile.command";
import { InjectRepository } from "@nestjs/typeorm";
import { MentorProfile } from "../entities/mentor_profile.entity";
import { In, Repository } from "typeorm";
import { GetUserBy } from "src/user/queries/get-user-by.query";
import { USER_PARAMS } from "src/auth/constants";
import { User } from "src/user/entities/user.entity";
import { LearnDirection } from "src/learn_direction/entities/learn_direction.entity";




@CommandHandler(CreateMentorProfileCommand)
export class CreateMentorProfileHandler implements ICommandHandler<CreateMentorProfileCommand> {
    constructor(
        private queryBus: QueryBus,
        @InjectRepository(MentorProfile) private readonly mentor: Repository<MentorProfile>,
        @InjectRepository(LearnDirection) private readonly learnDirection: Repository<LearnDirection>,
    ) {}
        

    async execute(command: CreateMentorProfileCommand): Promise<MentorProfile> {

        console.log(command)
        const stringId = command.createMentorProfileDto.userId.toString()
        const user = await this.queryBus.execute<GetUserBy, User | null>(new GetUserBy(USER_PARAMS.ID, stringId))
        const learn_directions = await this.learnDirection.find({where: {
            id: In(command.createMentorProfileDto.learn_directions)
        }})
        const mentor = this.mentor.create()

        mentor.user = user;
        mentor.learn_directions = learn_directions;
        mentor.userId = user.id

        console.log('mentor', mentor);
        return this.mentor.save(mentor)
    }
}