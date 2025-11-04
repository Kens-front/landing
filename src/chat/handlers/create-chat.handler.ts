import { CommandHandler, EventBus, EventsHandler, ICommandHandler, IEventHandler } from "@nestjs/cqrs";
import { CreateChatCommand } from "../commands/create-chat.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Chat } from "../entities/chat.entity";
import { In, Repository } from "typeorm";
import { User } from "src/user/entities/user.entity";



@EventsHandler(CreateChatCommand)
export class CreateChatHandler implements IEventHandler<CreateChatCommand> {
    constructor(
        @InjectRepository(Chat) private readonly chat: Repository<Chat>,
        @InjectRepository(User) private readonly user: Repository<User>,
    ) {}

    async handle(command: CreateChatCommand): Promise<Chat> {
        const users = await this.user.find({where: {id: In(command.createChatDto.userIds)}})

        const chat = this.chat.create();

        chat.users = users;

        return this.chat.save(chat);
    }
}