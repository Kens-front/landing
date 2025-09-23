import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { LessonService } from './lesson.service';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { UpdateLessonCommand } from './commands/update-lesson.command';
import { GetLessonsQuery } from './queries/get-lessons.query';
import { SetLessonDto } from './dto/set-lesson.dto';
import { SetLessonCommand } from './commands/set-lesson.command';

@Controller('lesson')
export class LessonController {
  constructor(
    private readonly lessonService: LessonService,
    private queryBus: QueryBus,
    private commandBus: CommandBus
  ) {}

  @Post()
  create(@Body() createLessonDto: CreateLessonDto) {
    return this.lessonService.create(createLessonDto);
  }

  @Get()
  findAll() {
    return this.queryBus.execute(new GetLessonsQuery());
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.lessonService.findOne(+id);
  }

  @Patch()
  update(@Param('id') id: string, @Body() updateLessonDto: UpdateLessonDto) {
    return this.commandBus.execute(new UpdateLessonCommand({id, ...updateLessonDto}))
  }

  @Patch('/set')
  setLesson(@Param('id') id: string, @Body() setLessonDto: SetLessonDto) {
    return this.commandBus.execute(new SetLessonCommand(setLessonDto))
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.lessonService.remove(+id);
  }
}
