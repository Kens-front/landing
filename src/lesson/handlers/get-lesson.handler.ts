import { IQueryHandler, QueryBus, QueryHandler } from "@nestjs/cqrs";
import { GetLessonQuery } from "../queries/get-lesson.query";
import { InjectRepository } from "@nestjs/typeorm";
import { Lesson } from "../entities/lesson.entity";
import { Repository } from "typeorm";
import { HttpException } from "@nestjs/common";
import { GetUserFullQuery } from "src/user/queries/get-user-full.query";





@QueryHandler(GetLessonQuery)
export class GetLessonHandler implements IQueryHandler<GetLessonQuery> {
    constructor(
        @InjectRepository(Lesson) private readonly lesson: Repository<Lesson>,
        private queryBus: QueryBus,
    ) {}

    async execute(query: GetLessonQuery): Promise<Omit<Lesson, 'students' | 'calculateMentorPayout' > & {
        studentIds: number [], 
        studentFullname: string 
        mentorFullname: string
    } | null> {
        const lesson = await this.lesson.findOne({where: {id: query.lessonId}, relations: ['students', 'mentor']})

        const [student, mentor] = await Promise.all([
            this.queryBus.execute(new GetUserFullQuery(lesson.students[0]?.userId)),
            this.queryBus.execute(new GetUserFullQuery(lesson.mentor.userId))]
        )


        if (!student || !mentor) {
            throw new HttpException('Не найден ментор или студент', 404)
        }

        if (!lesson) {
            throw new HttpException('not found', 404)
        }
        return {
            ...lesson, 
            studentIds: lesson.students.map(student => student.userId),
            studentFullname: student.user.fullname,
            mentorFullname: mentor.user.fullname,
        }
    }
}