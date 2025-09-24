import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { CreateLessonCommand } from "../commands/create-lesson.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Lesson } from "../entities/lesson.entity";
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
        @InjectRepository(Payment) private readonly paymentRepository: Repository<Payment>,
        @InjectRepository(MentorAvailability) private readonly availabilityRepo: Repository<MentorAvailability>
    ) {}

    async execute(command: CreateLessonCommand): Promise<Lesson> {
        const { studentIds, mentorId, paymentId, ...lessonData } = command.createLessonDto;

        // Проверяем существование связанных сущностей
        const students = await this.studentRepository.find({ where: { id: In(studentIds) } });
        if (students.length !== studentIds.length) {
            throw new HttpException(`One or more students not found`, 404);
        }

        const mentor = await this.mentorRepository.findOne({ where: { id: mentorId } });
        if (!mentor) {
            throw new HttpException(`Mentor with id ${mentorId} not found`, 404);
        }

        const payment = await this.paymentRepository.findOne({ where: { id: paymentId } });
        if (!payment) {
            throw new HttpException(`Payment with id ${paymentId} not found`, 404);
        }

        // Проверка входных данных времени/даты
        const { date, start_time, duration } = lessonData as any;
        if (!date || !start_time) {
            throw new BadRequestException('date and start_time are required');
        }
        const end_time = addMinutesToTime(start_time, duration);

        // Пересечения по студентам/ментору
        const overlaps = await this.lessonRepository.createQueryBuilder('lesson')
            .leftJoin('lesson.students', 'student')
            .where('(lesson.mentorId = :mentorId OR student.id IN (:...studentIds))', { mentorId, studentIds })
            .andWhere('lesson.date = :date', { date })
            .andWhere(':start < lesson.end_time AND :end > lesson.start_time', { start: start_time, end: end_time })
            .getMany();
        if (overlaps.length > 0) {
            throw new ConflictException('Time slot is not available for mentor or students');
        }

        // Проверка доступности ментора
        const availability = await this.availabilityRepo.find({ where: { mentorProfileId: mentor.id } });
        const startDateTime = formatDateToISO(date, start_time);
        const endDateTime = formatDateToISO(date, end_time);
        const fitsAvailability = availability.some((slot) => {
            // Теперь slot.start и slot.end уже в ISO формате (Date объекты)
            const slotStart = slot.start;
            const slotEnd = slot.end;
            return slotStart.getTime() <= startDateTime.getTime() && slotEnd.getTime() >= endDateTime.getTime();
        });
        if (!fitsAvailability) {
            throw new ConflictException('Lesson is outside mentor availability');
        }

        // Создаем урок с правильными связями
        const lesson = this.lessonRepository.create({
            ...lessonData,
            date,
            start_time,
            end_time,
            students,
            mentor,
            payment
        });

        return this.lessonRepository.save(lesson);
    }
}