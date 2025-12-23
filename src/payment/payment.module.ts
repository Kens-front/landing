import { Module } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { PaymentController } from './payment.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from './entities/payment.entity';
import { CreatePaymentHandler } from './handlers/create-payment.handler';
import { GetPaymentsHandler } from './handlers/get-payments.query';
import { Lesson } from 'src/lesson/entities/lesson.entity';
import { StudentProfile } from 'src/student_profile/entities/student_profile.entity';
import { LessonCredit } from 'src/lesson-credits/entities/lesson-credit.entity';
import { UpdatePaymentHandler } from './handlers/update-payment.handle';


const handlers = [
  CreatePaymentHandler,
  GetPaymentsHandler,
  UpdatePaymentHandler
];

@Module({
  imports: [TypeOrmModule.forFeature([Payment, Lesson, StudentProfile, LessonCredit,])],
  controllers: [PaymentController],
  providers: [PaymentService, ...handlers],
})
export class PaymentModule {}
