import { LESSON_STATUS } from "../entities/lesson.entity"

export interface ILessonQuery {
    userId: number
    status?: LESSON_STATUS
}
export class GetLessonsQuery {
    constructor(public params?: ILessonQuery) {}
}