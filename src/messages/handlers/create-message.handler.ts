import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { CreateMessageCommand } from "../commands/create-message.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Message } from "../entities/message.entity";
import { Repository } from "typeorm";
import { Chat } from "src/chat/entities/chat.entity";
import { HttpException } from "@nestjs/common";
import { AppGateway } from "src/app.gateway";
import { User } from "src/user/entities/user.entity";



@CommandHandler(CreateMessageCommand)
export class CreateMessageHandler implements ICommandHandler<CreateMessageCommand> {
    constructor(
        @InjectRepository(Message) private readonly message: Repository<Message>,
        @InjectRepository(Chat) private readonly chat: Repository<Chat>,
        @InjectRepository(User) private readonly user: Repository<User>,
        private readonly mainGateway: AppGateway,
    ) {}

    async execute(command: CreateMessageCommand): Promise<any> {
        const chat = await this.chat.findOne({
            where: { id: command.createMessageDto.chatId },
            relations: ['messages', 'users'],
        });

        if (!chat) {
            throw new HttpException('not found chat', 404);
        }
 
        const user = await this.user.findOne({ where: { id: command.createMessageDto.senderId } });

        if (!user) {
            throw new HttpException('not found sender', 404);
        }

        if (!chat.users.some((chatUser) => chatUser.id === user.id)) {
            throw new HttpException('sender is not part of chat', 403);
        }

        const trimmedText = command.createMessageDto.text.trim();
        if (!trimmedText) {
            throw new HttpException('message text is empty', 400);
        }

        const message = this.message.create({
            senderId: command.createMessageDto.senderId,
            text: trimmedText,
            chatId: chat.id,
            sender: `${user.first_name} ${user.last_name}`,
            chat,
        });
        const createdMessage = await this.message.save(message);

        chat.users.forEach((chatUser) => {
            this.mainGateway?.sendToUser(`${chatUser.id}`, 'SEND_MESSAGE', createdMessage);
        });
        return createdMessage;

    }
}