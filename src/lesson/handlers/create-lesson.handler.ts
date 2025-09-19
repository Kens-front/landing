import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { CreateLessonCommand } from "../commands/create-lesson.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Lesson } from "../entities/lesson.entity";
import { Repository } from "typeorm";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { MentorProfile } from "src/mentor_profile/entities/mentor_profile.entity";
import { Payment } from "src/payment/entities/payment.entity";
import { HttpException } from "@nestjs/common";

@CommandHandler(CreateLessonCommand)
export class CreateLessonHandler implements ICommandHandler<CreateLessonCommand> {
    constructor(
        @InjectRepository(Lesson) private readonly lessonRepository: Repository<Lesson>,
        @InjectRepository(StudentProfile) private readonly studentRepository: Repository<StudentProfile>,
        @InjectRepository(MentorProfile) private readonly mentorRepository: Repository<MentorProfile>,
        @InjectRepository(Payment) private readonly paymentRepository: Repository<Payment>
    ) {}

    async execute(command: CreateLessonCommand): Promise<Lesson> {
        const { studentId, mentorId, paymentId, ...lessonData } = command.createLessonDto;

        // Проверяем существование связанных сущностей
        const student = await this.studentRepository.findOne({ where: { id: studentId } });
        if (!student) {
            throw new HttpException(`Student with id ${studentId} not found`, 404);
        }

        const mentor = await this.mentorRepository.findOne({ where: { id: mentorId } });
        if (!mentor) {
            throw new HttpException(`Mentor with id ${mentorId} not found`, 404);
        }

        const payment = await this.paymentRepository.findOne({ where: { id: paymentId } });
        if (!payment) {
            throw new HttpException(`Payment with id ${paymentId} not found`, 404);
        }

        // Создаем урок с правильными связями
        const lesson = this.lessonRepository.create({
            ...lessonData,
            student,
            mentor,
            payment
        });

        return this.lessonRepository.save(lesson);
    }
}