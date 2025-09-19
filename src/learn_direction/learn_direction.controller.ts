import { Controller, Get, Post, Body, Patch, Param, Delete, HttpException, Query } from '@nestjs/common';
import { LearnDirectionService } from './learn_direction.service';
import { CreateLearnDirectionDto } from './dto/create-learn_direction.dto';
import { UpdateLearnDirectionDto } from './dto/update-learn_direction.dto';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CreateLearnDirection } from './commands/create-learn-direction.command';
import { GetLearnDirectionQuery } from './queries/get-learn-directions.query';
import { In } from 'typeorm';
import { DeleteLearnDirectionCommand } from './commands/delete-learn-direction.command';
import { UpdateLearnDirectionCommand } from './commands/update-learn-direction.command';

function getQueryData(query: any) {
  const where: any = {};
  

  if (Array.isArray(query.id)) {
      where.id = In(query.id);
  }

  if (typeof query.id === 'number') {
    where.id = query.id;
  }

  return where
}

@Controller('learn-direction')
export class LearnDirectionController {
  constructor(
    private commandBus: CommandBus,
    private queryBus: QueryBus
  ) {}

  @Post()
  create(@Body() learnDirection: CreateLearnDirectionDto) {
    try {
      return this.commandBus.execute(new CreateLearnDirection(learnDirection))
    } catch {
      throw new HttpException('qwe', 420);
    }
  }

  @Get()
  getAll(@Query() filterParams: {id: number | number []}) {
    try {
      return this.queryBus.execute(new GetLearnDirectionQuery({}))
    } catch {
      throw new HttpException('qwe', 420);
    }
  }

  @Delete(':id')
  deleteOne(@Param('id') id: string) {
    return this.commandBus.execute(new DeleteLearnDirectionCommand(+id));
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() learnDirection: UpdateLearnDirectionDto) {
    return this.commandBus.execute(new UpdateLearnDirectionCommand(+id, learnDirection))
  }

  // @Post()
  // create(@Body() createLearnDirectionDto: CreateLearnDirectionDto) {
  //   return this.learnDirectionService.create(createLearnDirectionDto);
  // }

  // @Get()
  // findAll() {
  //   return this.learnDirectionService.findAll();
  // }

  // @Get(':id')
  // findOne(@Param('id') id: string) {
  //   return this.learnDirectionService.findOne(+id);
  // }

  // @Patch(':id')
  // update(@Param('id') id: string, @Body() updateLearnDirectionDto: UpdateLearnDirectionDto) {
  //   return this.learnDirectionService.update(+id, updateLearnDirectionDto);
  // }

  // @Delete(':id')
  // remove(@Param('id') id: string) {
  //   return this.learnDirectionService.remove(+id);
  // }
}
