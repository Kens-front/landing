import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { MentorAvailabilityService } from './mentor-availability.service';
import { CreateMentorAvailabilityDto } from './dto/create-mentor-availability.dto';
import { UpdateMentorAvailabilityDto } from './dto/update-mentor-availability.dto';

@Controller('mentor-availability')
export class MentorAvailabilityController {
  constructor(private readonly mentorAvailabilityService: MentorAvailabilityService) {}

  @Post()
  create(@Body() createMentorAvailabilityDto: CreateMentorAvailabilityDto) {
    return this.mentorAvailabilityService.create(createMentorAvailabilityDto);
  }

  @Get()
  findAll() {
    return this.mentorAvailabilityService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.mentorAvailabilityService.findOne(+id);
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
