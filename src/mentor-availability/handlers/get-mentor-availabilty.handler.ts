import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { GetMentorAvailabiltiessQuery } from "../queries/get-mentor-availabilty.query";
import { InjectRepository } from "@nestjs/typeorm";
import { MentorAvailability } from "../entities/mentor-availability.entity";
import { Repository } from "typeorm";




@QueryHandler(GetMentorAvailabiltiessQuery)
export class GetMentorAvailabiltyHandler implements IQueryHandler<GetMentorAvailabiltiessQuery> {
    constructor(@InjectRepository(MentorAvailability) private readonly mentorAvailabilty: Repository<MentorAvailability>) {}

    async execute(query: GetMentorAvailabiltiessQuery): Promise<any> {
        return this.mentorAvailabilty.find({relations: ['mentor_profile']})
    }
}