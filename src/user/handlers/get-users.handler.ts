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

    private userFiltres: Record<RoleList, (userId?: number) => Promise<User []>> = {
        [RoleList.ADMIN]: async () => this.user.find(),

        [RoleList.MENTOR]: async (userId: number) => {
            const mentor = await this.queryBus.execute<GetMentorProfileQuery, MentorProfile>(new GetMentorProfileQuery(userId));
            const profiles = await this.studentProfile.find({where: {mentorId: mentor.id}});
            const studentIds = profiles.map(profile => profile.userId);
            const users = await this.user.find({where: {id: In(studentIds)}, relations: ['student_profile']})
 
            return users;
        },

        [RoleList.STUDENT]: async (userId: number) => {
            return this.user.find({where: {id: userId}})
        }
    }

    async execute(query: GetUsersQuery): Promise<User []> {

        if (!query.userId) {
            return this.user.find();
        }
        
        const user = await this.queryBus.execute<GetUserBy, User>(new GetUserBy(USER_PARAMS.ID, `${query.userId}`))

        if (!user) {
            throw new HttpException('not found user', 404);
        }
 
        return this.userFiltres[user.role](user.id)
    }

 
}