import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { GetMentorAvailabiltiesByUserIdQuery } from "../queries/get-mentor-ability-by-user-id.query";
import { InjectRepository } from "@nestjs/typeorm";
import { MentorAvailability } from "../entities/mentor-availability.entity";
import { Repository } from "typeorm";





@QueryHandler(GetMentorAvailabiltiesByUserIdQuery)
export class GetMentorAvailabiltiesByUserIdHandler implements IQueryHandler<GetMentorAvailabiltiesByUserIdQuery> {
    constructor(@InjectRepository(MentorAvailability) private mentorAvaibilit: Repository<MentorAvailability>) {}

    async execute(query: GetMentorAvailabiltiesByUserIdQuery): Promise<any> {
        return this.mentorAvaibilit.find({where: {mentorProfileId: query.userId}})
    }
}