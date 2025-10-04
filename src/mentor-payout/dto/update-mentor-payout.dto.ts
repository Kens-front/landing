import { PartialType } from '@nestjs/mapped-types';
import { CreateMentorPayoutDto } from './create-mentor-payout.dto';

export class UpdateMentorPayoutDto extends PartialType(CreateMentorPayoutDto) {}
