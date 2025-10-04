import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { MentorPayoutService } from './mentor-payout.service';
import { CreateMentorPayoutDto } from './dto/create-mentor-payout.dto';
import { UpdateMentorPayoutDto } from './dto/update-mentor-payout.dto';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CreateMentorPayoutCommand } from './commands/create-mentor-payout.command';
import { GetMentorPayoutsQuery } from './queries/get-mentor-payouts.query';

@Controller('mentor-payout')
export class MentorPayoutController {
  constructor(
    private commandBus: CommandBus,
    private queryBus: QueryBus,
    private readonly mentorPayoutService: MentorPayoutService
  ) {}

  @Post()
  create(@Body() createMentorPayoutDto: CreateMentorPayoutDto) {
    return this.commandBus.execute(new CreateMentorPayoutCommand(createMentorPayoutDto));
  }

  @Get()
  findAll(
    @Query('userId') userId: string
  ) {
    return this.queryBus.execute(new GetMentorPayoutsQuery({userId: +userId}));
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.mentorPayoutService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateMentorPayoutDto: UpdateMentorPayoutDto) {
    return this.mentorPayoutService.update(+id, updateMentorPayoutDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.mentorPayoutService.remove(+id);
  }
}
