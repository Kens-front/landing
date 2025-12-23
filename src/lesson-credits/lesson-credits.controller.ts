import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { LessonCreditsService } from './lesson-credits.service';
import { CreateLessonCreditDto } from './dto/create-lesson-credit.dto';
import { UpdateLessonCreditDto } from './dto/update-lesson-credit.dto';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CreateLessonCredit } from './commands/create-lesson-credit.command';
import { GetLessonCreditsQuery } from './queries/get-lesson-credits.query';

@Controller('lesson-credits')
export class LessonCreditsController {
  constructor(
    private readonly lessonCreditsService: LessonCreditsService,
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  @Post()
  create(@Body() createLessonCreditDto: CreateLessonCreditDto) {
    return this.commandBus.execute(new CreateLessonCredit(createLessonCreditDto))
  }

  @Get()
  findAll() {
    return this.queryBus.execute(new GetLessonCreditsQuery())
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.lessonCreditsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateLessonCreditDto: UpdateLessonCreditDto) {
    return this.lessonCreditsService.update(+id, updateLessonCreditDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.lessonCreditsService.remove(+id);
  }
}
