import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { GetLessonQuery } from "../queries/get-lesson.query";
import { InjectRepository } from "@nestjs/typeorm";
import { Lesson } from "../entities/lesson.entity";
import { Repository } from "typeorm";
import { HttpException } from "@nestjs/common";





@QueryHandler(GetLessonQuery)
export class GetLessonHandler implements IQueryHandler<GetLessonQuery> {
    constructor(@InjectRepository(Lesson) private readonly lesson: Repository<Lesson>) {}

    async execute(query: GetLessonQuery): Promise<Omit<Lesson, 'students' | 'calculateMentorPayout' > & {studentIds: number []} | null> {
        const lesson = await this.lesson.findOne({where: {id: query.lessonId}, relations: ['students', 'mentor', 'payout']})

        if (!lesson) {
            throw new HttpException('not found', 404)
        }
        return {...lesson, studentIds: lesson.students.map(student => student.userId)}
    }
}