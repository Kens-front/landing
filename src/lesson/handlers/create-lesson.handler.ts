import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { CreateLessonCommand } from "../commands/create-lesson.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Lesson, LESSON_STATUS } from "../entities/lesson.entity";
import { In, Repository } from "typeorm";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { Payment } from "src/payment/entities/payment.entity";
import { BadRequestException, HttpException, ConflictException } from "@nestjs/common";
import { MentorAvailability } from "src/mentor-availability/entities/mentor-availability.entity";
import { addMinutesToTime, formatDateToISO, addMinutesToISO, parseISOToDate } from "src/common";

@CommandHandler(CreateLessonCommand)
export class CreateLessonHandler implements ICommandHandler<CreateLessonCommand> {
    constructor(
        @InjectRepository(Lesson) private readonly lessonRepository: Repository<Lesson>,
        @InjectRepository(StudentProfile) private readonly studentRepository: Repository<StudentProfile>,
        @InjectRepository(MentorProfile) private readonly mentorRepository: Repository<MentorProfile>,
        @InjectRepository(MentorAvailability) private readonly availabilityRepo: Repository<MentorAvailability>
    ) {}

    async execute(command: CreateLessonCommand): Promise<Lesson> {
        const { studentIds, mentorId, ...lessonData } = command.createLessonDto;

        // Проверяем существование связанных сущностей
        const students = await this.studentRepository.find({ where: { userId: In(studentIds) } });
        const foundLesson = await this.lessonRepository.findOne({where: {students: {userId: In(command.createLessonDto.studentIds)}, status: LESSON_STATUS.AVAILABLE}});

        if (!foundLesson) {
            throw new HttpException(`Нет доступных занятий`, 404);
        }
        if (students.length !== studentIds.length) {
            throw new HttpException(`One or more students not found`, 404);
        }

        const mentor = await this.mentorRepository.findOne({ where: { userId: mentorId } });
        if (!mentor) {
            throw new HttpException(`Mentor with id ${mentorId} not found`, 404);
        }
 


        const end_time = addMinutesToTime(command.createLessonDto.start_time, foundLesson.duration);
 
        // // Пересечения по студентам/ментору
        const mentorOverlaps = await this.lessonRepository.createQueryBuilder('l')
            .where('l.mentorId = :mentorId', { mentorId: mentor.id })
            .andWhere('l.date = :date', { date: command.createLessonDto.date })
            .andWhere('l.id != :id', { id: foundLesson.id })
            .andWhere(':start < l.end_time AND :end > l.start_time', { start: command.createLessonDto.start_time, end: end_time })
            .getMany();
  
       
        if (mentorOverlaps.length > 0) {
            throw new BadRequestException('Пересечение с другими занятиями ментора');
        }
  
        const studentOverlaps = await this.lessonRepository
            .createQueryBuilder('lesson')
            .leftJoin('lesson.students', 'student')
            .where('student.id IN (:...ids)', { ids: students.map(student => student.id) })
            .andWhere('lesson.date = :date', { date: command.createLessonDto.date })
            .andWhere('lesson.id != :id', { id: foundLesson.id })
            .andWhere(':start < lesson.end_time AND :end > lesson.start_time', { start: command.createLessonDto.start_time, end: end_time })
            .getMany();


        if (studentOverlaps.length > 0) {
            throw new BadRequestException('Пересечение с другими занятиями студента');
        }

        Object.assign(foundLesson, {
            ...command.createLessonDto,
            duration: command.createLessonDto.duration,
            end_time,
            students,
            mentorId: mentor.id,
            status: LESSON_STATUS.PLANNED
        })

        return this.lessonRepository.save(foundLesson);
    }
}