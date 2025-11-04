import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateMessageDto } from './dto/update-message.dto';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CreateMessageCommand } from './commands/create-message.command';
import { GetMessagesByChatIdQuery } from './queries/get-messages-by-chat-id.query';
import { ReadMessageDto } from './commands/read-messages.dto';
import { ReadMessagesCommand } from './commands/read-messages.command';

@Controller('messages')
export class MessagesController {
  constructor(
    private readonly messagesService: MessagesService,
    private commandBus: CommandBus,
    private queryBus: QueryBus,
  ) {}

  @Post()
  create(@Body() createMessageDto: CreateMessageDto) {
    return this.commandBus.execute(new CreateMessageCommand(createMessageDto));
  }

  @Get()
  findAll() {
    return this.messagesService.findAll();
  }

  @Get('/chat-id/:id')
  findAllByChatId(@Param('id') id: string) {
    return this.queryBus.execute(new GetMessagesByChatIdQuery(+id));
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.messagesService.findOne(+id);
  }

  @Patch('/read')
  read(id: string, @Body() updateMessageDto: ReadMessageDto) {
    return this.commandBus.execute(new ReadMessagesCommand(updateMessageDto.messageIds))
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateMessageDto: UpdateMessageDto) {
    return this.messagesService.update(+id, updateMessageDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.messagesService.remove(+id);
  }
}
