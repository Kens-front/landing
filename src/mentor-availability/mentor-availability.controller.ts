import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { MentorAvailabilityService } from './mentor-availability.service';
import { CreateMentorAvailabilityDto } from './dto/create-mentor-availability.dto';
import { UpdateMentorAvailabilityDto } from './dto/update-mentor-availability.dto';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CreateMentorAvailabilityCommand } from './commands/create-mentor-availablity.command';
import { GetMentorAvailabiltiessQuery } from './queries/get-mentor-availabilty.query';
import { GetMentorAvailabiltiesByUserIdQuery } from './queries/get-mentor-ability-by-user-id.query';

@Controller('mentor-availability')
export class MentorAvailabilityController {
  constructor(
    private readonly mentorAvailabilityService: MentorAvailabilityService,
    private commandBus: CommandBus,
    private queryBus: QueryBus
  ) {}

  @Post()
  create(@Body() createMentorAvailabilityDto: { slots: CreateMentorAvailabilityDto [], userId: number}) {
    return this.commandBus.execute(new CreateMentorAvailabilityCommand(createMentorAvailabilityDto))
  }

  @Get()
  findAll() {
    return this.queryBus.execute(new GetMentorAvailabiltiessQuery())
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.queryBus.execute(new GetMentorAvailabiltiesByUserIdQuery(+id));
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateMentorAvailabilityDto: UpdateMentorAvailabilityDto) {
    return this.mentorAvailabilityService.update(+id, updateMentorAvailabilityDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.mentorAvailabilityService.remove(+id);
  }
}
