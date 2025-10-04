import { Module } from '@nestjs/common';
import { MentorPayoutService } from './mentor-payout.service';
import { MentorPayoutController } from './mentor-payout.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MentorPayout } from './entities/mentor-payout.entity';
import { CreateMentorPayoutHandler } from './handlers/create-mentor-payout.handler';
import { GetMentorPayoutsHandler } from './handlers/get-mentor-payouts.handler';

const handlers = [
  CreateMentorPayoutHandler,
  GetMentorPayoutsHandler
]
@Module({
  imports: [TypeOrmModule.forFeature([MentorPayout])],
  controllers: [MentorPayoutController],
  providers: [MentorPayoutService, ...handlers],
})
export class MentorPayoutModule {}
