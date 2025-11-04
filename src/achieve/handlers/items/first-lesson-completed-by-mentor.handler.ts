import { CommandBus, EventBus, EventsHandler, IEventHandler, QueryBus } from "@nestjs/cqrs";
import { InjectRepository } from "@nestjs/typeorm";
import { UpdateAchieveCommand } from "src/achieve/commands/update-achieve.command";
import { AchieveGateway } from "src/achieve/gateways/achieve.gateway";
import { EAchieves } from "src/achieve/types";
import { LessonCompleteEvent } from "src/lesson/events/lesson-completed.event";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { User } from "src/user/entities/user.entity";
import { In, Repository } from "typeorm";





@EventsHandler(LessonCompleteEvent)
export class FirstLessonCompletedByMentor implements IEventHandler<LessonCompleteEvent> {
    constructor(
        private queryBus: QueryBus,
        private command: CommandBus,
        @InjectRepository(User) private readonly user: Repository<User>,
        @InjectRepository(MentorProfile) private readonly mentor: Repository<MentorProfile>,
        @InjectRepository(StudentProfile) private readonly student: Repository<StudentProfile>,
    ) {}

    async handle(event: LessonCompleteEvent) {
        const { userIds } = event

        const mentors = await this.mentor.find({where: {userId: In(userIds)}, relations: ['lessons']})
        const students = await this.student.find({where: {userId: In(userIds)}, relations: ['lessons']})

        const users = [...mentors, ...students];


        const usersWithFirstLesson = users.filter(user => user.lessons.length === 1 && user);

        const requestsForAchieve = users.map(user =>  this.command.execute(new UpdateAchieveCommand({userId: user.userId, code: EAchieves.FIRST_LESSON_COMPLETED})))
 
        return Promise.all(requestsForAchieve)
 
    }
}