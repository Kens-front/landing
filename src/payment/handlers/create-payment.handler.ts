import { CommandHandler, ICommandHandler, QueryBus } from "@nestjs/cqrs";
import { CreatePaymentCommand } from "../commands/create-payment.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Payment } from "../entities/payment.entity";
import { EntityManager, Repository } from "typeorm";
import { Lesson, LESSON_STATUS } from "src/lesson/entities/lesson.entity";
import { LESSON_DURATION, PAYMENT_STATUS } from "../types";
import { HttpException } from "@nestjs/common";
import { GetStudentProfileQuery } from "src/student_profile/queries/get-student-profile.query";
import { StudentProfile } from "src/student_profile/entities/student_profile.entity";
import { LessonCredit } from "src/lesson-credits/entities/lesson-credit.entity";
import { GetUserBy } from "src/user/queries/get-user-by.query";
import { USER_PARAMS } from "src/auth/constants";




@CommandHandler(CreatePaymentCommand)
export class CreatePaymentHandler implements ICommandHandler<CreatePaymentCommand> {
    constructor(
        @InjectRepository(Payment) private readonly payment: Repository<Payment>,
        @InjectRepository(LessonCredit) private readonly lessonCredits: Repository<LessonCredit>,
        private readonly entityManager: EntityManager,
        private queryBus: QueryBus,
    ) {}

    async execute(command: CreatePaymentCommand): Promise<any> {
        const user = await this.queryBus.execute(new GetUserBy(USER_PARAMS.ID, `${command.userId}`))

        if (!user) {
            throw new HttpException('Нет доступа', 403);
        }

        const payment = this.payment.create(command.createPaymentDto);

        payment.user = user;


        return this.payment.save(payment)
    }
}