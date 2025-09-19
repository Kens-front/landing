import { CommandHandler, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { UpdateLessonCommand } from "../commands/update-lesson.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Lesson, LESSON_STATUS } from "../entities/lesson.entity";
import { Repository } from "typeorm";
import { HttpException } from "@nestjs/common";
import { GetUserBy } from "src/user/queries/get-user-by.query";
import { USER_PARAMS } from "src/auth/constants";
import { GetMentorProfileQuery } from "src/mentor_profile/queries/get-mentor-profile.query";







@CommandHandler(UpdateLessonCommand) 
export class UpdateLessonHandler implements ICommandHandler<UpdateLessonCommand> {
    constructor(
        @InjectRepository(Lesson) private readonly lesson: Repository<Lesson>,
        private queryBus: QueryBus,
    ) {}

    async execute(command: UpdateLessonCommand): Promise<any> {
        const {mentorId, studentId,  ...dto} = command.updateLessonDto
        const lesson = await this.lesson.findOne({where: {student: {userId: command.updateLessonDto.studentId}, status: LESSON_STATUS.PLANNED}})
        
        if (!lesson) {
            throw new HttpException('not found lesson', 404);
        }

        const mentor = await this.queryBus.execute(new GetMentorProfileQuery(mentorId));
        console.log('mentor', mentor)
        lesson.mentor = mentor;

        return this.lesson.update({id: lesson.id}, {...lesson, ...dto});
        
    }
}