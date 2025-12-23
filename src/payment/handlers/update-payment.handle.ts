import { CommandBus, CommandHandler, ICommandHandler, QueryBus } from "@nestjs/cqrs";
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
import { UpdatePaymentDto } from "../dto/update-payment.dto";
import { UpdatePaymentCommand } from "../commands/update-payment.command";
import { LessonSlotStatus } from "src/lesson-credits/types";
import { User } from "src/user/entities/user.entity";



@CommandHandler(UpdatePaymentCommand)
export class UpdatePaymentHandler
  implements ICommandHandler<UpdatePaymentCommand>
{
  constructor(
    private readonly entityManager: EntityManager,
  ) {}

  async execute(command: UpdatePaymentCommand): Promise<Payment> {
    const { status, id } = command.dto;
 

    return this.entityManager.transaction(async manager => {
        // 1. ЛОЧИМ ТОЛЬКО payment
        const payment = await manager.findOne(Payment, {
          where: { id },
          lock: { mode: 'pessimistic_write' },
        });
      
        if (!payment) {
          throw new HttpException('Платёж не найден', 404);
        }
      
        // 2. Подгружаем связи БЕЗ lock
        payment.user = await manager.findOneOrFail(User, {
          where: { id: payment.userId },
        });
      
        const existingCredits = await manager.count(LessonCredit, {
          where: { payment: { id: payment.id } },
        });
      
        const wasPaid = payment.status === PAYMENT_STATUS.PAID;
        const willBePaid = command.dto.status === PAYMENT_STATUS.PAID;
      
        payment.status = command.dto.status;
      
        // 3. Создаём кредиты ТОЛЬКО при переходе в PAID
        if (!wasPaid && willBePaid && existingCredits === 0) {
          const credits = Array.from(
            { length: payment.lessons_count },
            () =>
              manager.create(LessonCredit, {
                user: payment.user,
                payment: payment,
                status: LessonSlotStatus.AVAILABLE,
              }),
          );
      
          await manager.save(LessonCredit, credits);
        }
      
        // 4. Сохраняем payment
        return await manager.save(payment);
      });      
  }
}
