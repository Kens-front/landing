import { CommandBus, CommandHandler, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { UpdateMentorCommand } from "../commands/update-mentor.command";
import { InjectRepository } from "@nestjs/typeorm";
import { MentorProfile } from "../entities/mentor_profile.entity";
import { In, Repository } from "typeorm";
import { LearnDirection } from "src/learn_direction/entities/learn_direction.entity";
import { GetUserBy } from "src/user/queries/get-user-by.query";
import { USER_PARAMS } from "src/auth/constants";
import { EntityManager } from "typeorm";




@CommandHandler(UpdateMentorCommand)
export class UpdateMentorProfileHandler implements ICommandHandler<UpdateMentorCommand> {
    constructor(
        @InjectRepository(MentorProfile) private readonly mentor: Repository<MentorProfile>,
        @InjectRepository(LearnDirection) private readonly learnDirection: Repository<LearnDirection>,
        private queryBus: QueryBus,
        private readonly entityManager: EntityManager,
    ) {}

    async execute(command: UpdateMentorCommand): Promise<{isOk: boolean}> {

        await this.entityManager.transaction(async (manager) => {
            const user = await this.queryBus.execute(new GetUserBy(USER_PARAMS.ID, `${command.updateMentorDto.userId}`))

            const mentorRepo = manager.getRepository(MentorProfile)
            const learnRepo = manager.getRepository(LearnDirection)

            const mentorProfile = await mentorRepo.findOne({ where: { userId: user.id } })
            if (!mentorProfile) return

            if (command.updateMentorDto.learn_directions?.length) {
                const learnDirections = await learnRepo.find({ where: { id: In(command.updateMentorDto.learn_directions) } })
                mentorProfile.learn_directions = learnDirections
            }

            // If level is provided in DTO, update it as well
            if ((command.updateMentorDto as any).level !== undefined) {
                mentorProfile.level = (command.updateMentorDto as any).level
            }

            await mentorRepo.save(mentorProfile)
        })

        return {isOk: true}
    }
}