import { EventBus, IQueryHandler, QueryBus, QueryHandler } from "@nestjs/cqrs";
import { GetUsersQuery } from "../queries/get-users.query";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "../entities/user.entity";
import { In, Repository } from "typeorm";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { GetUserBy } from "../queries/get-user-by.query";
import { USER_PARAMS } from "src/auth/constants";
import { RoleList } from "../types";
import { HttpException } from "@nestjs/common";
import { GetMentorProfileQuery } from "src/mentor_profile/queries/get-mentor-profile.query";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { LessonCompleteEvent } from "src/lesson/events/lesson-completed.event";


@QueryHandler(GetUsersQuery) 
export class GetUsersHandler implements IQueryHandler<GetUsersQuery> {
    constructor(
        @InjectRepository(StudentProfile) private readonly studentProfile: Repository<StudentProfile>,
        @InjectRepository(User) private readonly user: Repository<User>,
        private queryBus: QueryBus,
        private eventBus: EventBus
    ) {}

    private userFiltres: Record<RoleList, (pararms: {userId: number, role: RoleList,}) => Promise<User []>> = {
        [RoleList.ADMIN]: async (pararms) => this.user.find({where: {id: pararms.userId, ...pararms}}),

        [RoleList.MENTOR]: async (pararms) => {
            const mentor = await this.queryBus.execute<GetMentorProfileQuery, MentorProfile>(new GetMentorProfileQuery(pararms.userId));
            const profiles = await this.studentProfile.find({where: {mentorId: mentor.id}});
            const studentIds = profiles.map(profile => profile.userId);
            const users = await this.user.find({where: {id: In(studentIds)}, relations: ['student_profile']})
 
            return users;
        },

        [RoleList.STUDENT]: async (pararms) => {
            return this.user.find({where: {id: pararms.userId, ...pararms}})
        }
    }

    async execute(query: GetUsersQuery): Promise<User []> {
        console.log(query.params);
         
        const {mentorId, ...params} = query.params
        const additionalParams: Partial<any> = {};

        if (query.params.mentorId) {
            const mentor = await this.queryBus.execute<GetMentorProfileQuery, MentorProfile>(new GetMentorProfileQuery(query.params.mentorId));
            additionalParams.student_profile = { mentorId: mentor.id };
        }

        console.log(additionalParams)
        if (!query.params.userId) {
            return this.user.find({relations: ['chats'], where: {...params, ...additionalParams}});
        }
        
        const user = await this.queryBus.execute<GetUserBy, User>(new GetUserBy(USER_PARAMS.ID, `${query.params.userId}`))

        if (!user) {
            throw new HttpException('not found user', 404);
        }
 
        console.log(additionalParams)
        return this.user.find({where: {id: query.params.userId, ...params, ...additionalParams, }})
    }

 
}