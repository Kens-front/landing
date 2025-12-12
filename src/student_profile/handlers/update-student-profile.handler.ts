import { CommandHandler, EventBus, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { UpdateStudentProfileCommand } from "src/student_profile/commands/update-student-profile.command";
import { InjectRepository } from "@nestjs/typeorm";
import { StudentProfile } from "../entities/student_profile.entity";
import { In, Repository } from "typeorm";
import { LearnDirection } from "src/learn_direction/entities/learn_direction.entity";
import { EntityManager } from "typeorm";
import { GetMentorProfileQuery } from "src/mentor_profile/queries/get-mentor-profile.query";
import { CreateChatHandler } from "src/chat/handlers/create-chat.handler";
import { CreateChatCommand } from "src/chat/commands/create-chat.command";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { CreateChatEvent } from "src/chat/events/create-chat.event";




@CommandHandler(UpdateStudentProfileCommand)
export class UpdateStudentProfileHandler implements ICommandHandler<UpdateStudentProfileCommand> {
    constructor(
        @InjectRepository(StudentProfile) private readonly student: Repository<StudentProfile>,
        @InjectRepository(LearnDirection) private readonly learnDirection: Repository<LearnDirection>,
        private queryBus: QueryBus,
        private eventBus: EventBus,
        private readonly entityManager: EntityManager,
    ) {}

    async execute(command: UpdateStudentProfileCommand): Promise<{isOk: boolean}> {

        const studentProfile = await this.student.findOne({where: {userId: command.userId}})
        const learnDirection = await this.learnDirection.findOne({where: {id: command.updateStudentProfileDto.learn_direction}})
 

        if (command.updateStudentProfileDto.mentorId) {
            const mentor = await this.queryBus.execute<GetMentorProfileQuery, MentorProfile>(new GetMentorProfileQuery(command.updateStudentProfileDto.mentorId))
            studentProfile.mentor = mentor
            this.eventBus.publish(new CreateChatEvent( [studentProfile.userId, mentor.userId]))
        }
 

        if (learnDirection) {
            studentProfile.learn_direction = learnDirection
        }
        
        await this.student.save(studentProfile)

        return {isOk: true}
    }
}