import { CommandHandler, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { SetLessonCommand } from "../commands/set-lesson.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Lesson, LESSON_STATUS } from "../entities/lesson.entity";
import { In, Repository } from "typeorm";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { ConflictException, HttpException } from "@nestjs/common";
import { GetMentorProfileQuery } from "src/mentor_profile/queries/get-mentor-profile.query";







@CommandHandler(SetLessonCommand)
export class SetLessonHandler implements ICommandHandler<SetLessonCommand> {
    constructor(
        @InjectRepository(Lesson) private readonly lessons: Repository<Lesson>,
        @InjectRepository(StudentProfile)
        private readonly studentProfileRepository: Repository<StudentProfile>,
        private queryBus: QueryBus,
    ){}

    async execute(command: SetLessonCommand): Promise<any> {
        const lesson = await this.lessons.findOne({where: {students: {id: In(command.setLEssonDto.studentIds)}, status: LESSON_STATUS.PLANNED}})

        if (!lesson) {
            throw new HttpException('not found lesson', 404);
        }

        const mentor = await this.queryBus.execute(new GetMentorProfileQuery(command.setLEssonDto.mentorId))
        const students = await this.studentProfileRepository.find({where: {id: In(command.setLEssonDto.studentIds)}});
        const start = command.setLEssonDto.start_time
        const end = new Date(start);
        end.setMinutes(end.getMinutes() + lesson.duration);

        console.log('start', start)
        console.log('end', end)
 

        const overlappingLessons = await this.lessons
        .createQueryBuilder('lesson')
        .leftJoin('lesson.students', 'student')
        .where(
          '(lesson.mentorId = :mentorId OR student.id IN (:...studentIds))',
          { mentorId: command.setLEssonDto.mentorId, studentIds:command.setLEssonDto.studentIds },
        )
        .andWhere('lesson.id != :lessonId', { lessonId: lesson.id }) // Исключаем текущее занятие
        .andWhere(
          ':start < lesson.end_time AND :end > lesson.start_time',
          { start, end },
        )
        .getMany();

        console.log('overlappingLessons', overlappingLessons)

        if (overlappingLessons.length > 0) {
            throw new ConflictException('Time slot is not available for mentor or students');
          }

          return this.lessons.manager.transaction(async (transactionalEntityManager) => {
            lesson.start_time = start;
            lesson.end_time = end;
            lesson.students = students;
            lesson.mentor = mentor;
            lesson.status = LESSON_STATUS.INPROGRESS; // Предполагаем, что статус меняется на "запланировано"
      
            return transactionalEntityManager.save(Lesson, lesson);
          });
    }
}