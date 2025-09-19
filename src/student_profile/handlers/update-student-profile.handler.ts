import { CommandHandler, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { UpdateStudentProfileCommand } from "src/student_profile/commands/update-student-profile.command";
import { InjectRepository } from "@nestjs/typeorm";
import { StudentProfile } from "../entities/student_profile.entity";
import { In, Repository } from "typeorm";
import { LearnDirection } from "src/learn_direction/entities/learn_direction.entity";
import { EntityManager } from "typeorm";
import { GetMentorProfileQuery } from "src/mentor_profile/queries/get-mentor-profile.query";




@CommandHandler(UpdateStudentProfileCommand)
export class UpdateStudentProfileHandler implements ICommandHandler<UpdateStudentProfileCommand> {
    constructor(
        @InjectRepository(StudentProfile) private readonly student: Repository<StudentProfile>,
        @InjectRepository(LearnDirection) private readonly learnDirection: Repository<LearnDirection>,
        private queryBus: QueryBus,
        private readonly entityManager: EntityManager,
    ) {}

    async execute(command: UpdateStudentProfileCommand): Promise<{isOk: boolean}> {

        const studentProfile = await this.student.findOne({where: {userId: command.updateStudentProfileDto.userId}})
        const learnDirection = await this.learnDirection.findOne({where: {id: command.updateStudentProfileDto.learn_direction}})
        const mentor = await this.queryBus.execute(new GetMentorProfileQuery(command.updateStudentProfileDto.mentorId))

        if (mentor) {
            studentProfile.mentor = mentor
        }

        if (learnDirection) {
            studentProfile.learn_direction = learnDirection
        }
        
        await this.student.save(studentProfile)

        return {isOk: true}
    }
}