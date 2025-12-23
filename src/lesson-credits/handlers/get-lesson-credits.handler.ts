import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { GetLessonCreditsQuery } from "../queries/get-lesson-credits.query";
import { InjectRepository } from "@nestjs/typeorm";
import { LessonCredit } from "../entities/lesson-credit.entity";
import { Repository } from "typeorm";





@QueryHandler(GetLessonCreditsQuery)
export class GetLessonCreditsHandler implements IQueryHandler<GetLessonCreditsQuery> {
    constructor(@InjectRepository(LessonCredit) private readonly lessonCredit: Repository<LessonCredit>) {}

    async execute(query: GetLessonCreditsQuery): Promise<any> {
        return this.lessonCredit.find()
    }
}