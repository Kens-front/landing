import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { CreateChatCommand } from "../commands/create-chat.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Chat } from "../entities/chat.entity";
import { In, Repository } from "typeorm";
import { User } from "src/user/entities/user.entity";



@CommandHandler(CreateChatCommand)
export class CreateChatHandler implements ICommandHandler<CreateChatCommand> {
    constructor(
        @InjectRepository(Chat) private readonly chat: Repository<Chat>,
        @InjectRepository(User) private readonly user: Repository<User>,
    ) {}

    async execute(command: CreateChatCommand): Promise<Chat> {
        const users = await this.user.find({
            where: { id: In(command.createChatDto.userIds) },
        });

        const chat = this.chat.create();
        chat.users = users;

        return this.chat.save(chat);
    }
}