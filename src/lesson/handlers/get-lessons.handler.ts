import { IQueryHandler, QueryBus, QueryHandler } from "@nestjs/cqrs";
import { GetLessonsQuery, ILessonQuery } from "../queries/get-lessons.query";
import { InjectRepository } from "@nestjs/typeorm";
import { Lesson } from "../entities/lesson.entity";
import { In, Repository } from "typeorm";
import { RoleList } from "src/user/types";
import { GetUserBy } from "src/user/queries/get-user-by.query";
import { USER_PARAMS } from "src/auth/constants";
import { User } from "src/user/entities/user.entity";
import { HttpException } from "@nestjs/common";
import { GetMentorProfileQuery } from "src/mentor_profile/queries/get-mentor-profile.query";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";




@QueryHandler(GetLessonsQuery)
export class GetLessonsHandler implements IQueryHandler<GetLessonsQuery> {
    constructor(
        @InjectRepository(Lesson) private readonly lesson: Repository<Lesson>,
        private queryBus: QueryBus
    ) {}

    private lessonFilter: Record<RoleList, (params: ILessonQuery) => Promise<Lesson []>> = {
        admin: (params) => {
            const {userId, ...query} = params
            return this.lesson.find({relations: ['payment', 'students', 'mentor'], where: {...query}})
        },
        mentor: async (params) => {
            const {userId, ...query} = params
            const mentor = await this.queryBus.execute<GetMentorProfileQuery, MentorProfile>(new GetMentorProfileQuery(userId))
            return this.lesson.find({relations: ['payment', 'students', 'mentor'], where: {mentorId: mentor.id, ...query}})
        },
        student: (params) => { 
            const {userId, ...query} = params
            return this.lesson.find({relations: ['payment', 'students', 'mentor'], where: {students: {userId: userId}, ...query}})
        }
    }
    async execute(query: GetLessonsQuery): Promise<Lesson []> {

        if (!query.params.userId) {
            return this.lesson.find({relations: ['payment', 'students', 'mentor']});
        }

        const user = await this.queryBus.execute<GetUserBy, User>(new GetUserBy(USER_PARAMS.ID, `${query.params.userId}`))

        if (!user) {
            throw new HttpException('not found user', 404);
        }
        return this.lessonFilter[user.role](query.params)
    }
}