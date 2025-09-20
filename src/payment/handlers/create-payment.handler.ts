import { CommandHandler, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { CreatePaymentCommand } from "../commands/create-payment.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Payment } from "../entities/payment.entity";
import { EntityManager, Repository } from "typeorm";
import { Lesson } from "src/lesson/entities/lesson.entity";
import { LESSON_DURATION, PAYMENT_STATUS } from "../types";
import { HttpException } from "@nestjs/common";
import { GetStudentProfileQuery } from "src/student_profile/queries/get-student-profile.query";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";




@CommandHandler(CreatePaymentCommand)
export class CreatePaymentHandler implements ICommandHandler<CreatePaymentCommand> {
    constructor(
        @InjectRepository(Payment) private readonly payment: Repository<Payment>,
        @InjectRepository(Lesson) private readonly lesson: Repository<Lesson>,
        private readonly entityManager: EntityManager,
        private queryBus: QueryBus,
    ) {}

    async execute(command: CreatePaymentCommand): Promise<Payment> {
       return this.entityManager.transaction(async transactionalEntityManager => {
            const payment = await transactionalEntityManager.create(Payment, command.createPaymentDto);
            const student = await this.queryBus.execute<GetStudentProfileQuery, StudentProfile>(new GetStudentProfileQuery(command.createPaymentDto.studentId));
            const lessons: Lesson [] = [];
            console.log('student', student);
            if (!student) {
                throw new HttpException('not foud user', 404);
            }

            for(let i = 0; i < payment.lessons_count; i++) {
                const lesson = this.lesson.create({
                    duration: payment.lesson_duration, 
                    price: this.calculateLessonPrice(payment.lesson_duration),
                    students: [student],
                    lesson_type: command.createPaymentDto.lesson_type
                })
                lessons.push(lesson)
            }

            await this.entityManager.save(Lesson, lessons);

            payment.lessons = lessons;
            payment.student = student;
            payment.status = PAYMENT_STATUS.SUCCESS;
            payment.total_sum = this.createTotalSum(lessons);

            return transactionalEntityManager.save(Payment, payment)
       })
    }

    private calculateLessonPrice(duration: LESSON_DURATION) {
        return 2500 * (duration / 60);
    }

    private createTotalSum(lessons: Lesson[]) {
        return lessons.reduce((acc, lesson) => {
            return acc + lesson.price
        }, 0);
    }
}