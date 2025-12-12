import { CommandHandler, EventsHandler, IEventHandler } from "@nestjs/cqrs";
import { CreateChatEvent } from "../events/create-chat.event";
import { InjectRepository } from "@nestjs/typeorm";
import { Chat } from "../entities/chat.entity";
import { In, Repository } from "typeorm";
import { User } from "src/user/entities/user.entity";



@EventsHandler(CreateChatEvent)
export class CreateChatHandler implements IEventHandler<CreateChatEvent> {
    constructor(
        @InjectRepository(Chat) private readonly chat: Repository<Chat>,
        @InjectRepository(User) private readonly user: Repository<User>,
    ) {}

    async handle(event: CreateChatEvent): Promise<Chat> {
        const users = await this.user.find({
            where: { id: In(event.userIds) },
        });

        const chat = this.chat.create();
        chat.users = users;

        console.log(chat);
        return this.chat.save(chat);
    }
}
