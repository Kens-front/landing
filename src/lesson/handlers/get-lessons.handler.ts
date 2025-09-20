import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { GetLessonsQuery } from "../queries/get-lessons.query";
import { InjectRepository } from "@nestjs/typeorm";
import { Lesson } from "../entities/lesson.entity";
import { Repository } from "typeorm";




@QueryHandler(GetLessonsQuery)
export class GetLessonsHandler implements IQueryHandler<GetLessonsQuery> {
    constructor(@InjectRepository(Lesson) private readonly lesson: Repository<Lesson>) {}

    async execute(query: GetLessonsQuery): Promise<Lesson []> {
        return this.lesson.find({relations: ['payment', 'students', 'mentor']})
    }
}