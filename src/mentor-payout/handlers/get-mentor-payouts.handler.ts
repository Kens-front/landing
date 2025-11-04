import { IQueryHandler, QueryBus, QueryHandler } from "@nestjs/cqrs";
import { GetMentorPayoutsQuery, IMentorPayoutFilter } from "../queries/get-mentor-payouts.query";
import { InjectRepository } from "@nestjs/typeorm";
import { MentorPayout } from "../entities/mentor-payout.entity";
import { Repository } from "typeorm";
import { RoleList } from "src/user/types";
import { GetMentorProfileQuery } from "src/mentor_profile/queries/get-mentor-profile.query";
import { HttpException } from "@nestjs/common";
import { GetUserBy } from "src/user/queries/get-user-by.query";
import { USER_PARAMS } from "src/auth/constants";
import { User } from "src/user/entities/user.entity";







@QueryHandler(GetMentorPayoutsQuery) 
export class GetMentorPayoutsHandler implements IQueryHandler<GetMentorPayoutsQuery> {
    constructor(
        @InjectRepository(MentorPayout) private readonly payout: Repository<MentorPayout>,
        private queryBus: QueryBus
    ) {}

    private rolesFilter: Record<RoleList, (params: Partial<IMentorPayoutFilter> & {mentorId: number}) => Promise<MentorPayout [] | undefined>> = {
        admin: (params) => this.payout.find(),
        mentor: (params) => {
            const {userId, ...filter} = params;
            return this.payout.find({where: {...filter}})
        },
        student: () => undefined
    }
    async execute(query: GetMentorPayoutsQuery): Promise<MentorPayout []> {
        const {userId, ...filter} = query.params;

        if (!userId) {
            return this.payout.find({relations: ['lesson']});
        }

        const user = await this.queryBus.execute<GetUserBy, User>(new GetUserBy(USER_PARAMS.ID, `${userId}`))
        const mentor = await this.queryBus.execute(new GetMentorProfileQuery(userId))

        if (!mentor || !user) {
            throw new HttpException('mentor has not found', 404)
        }
        
        return this.rolesFilter[user.role]({...filter, mentorId: mentor.id});
    }
}