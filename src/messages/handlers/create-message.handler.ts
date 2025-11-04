import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { CreateMessageCommand } from "../commands/create-message.command";
import { InjectRepository } from "@nestjs/typeorm";
import { Message } from "../entities/message.entity";
import { Repository } from "typeorm";
import { Chat } from "src/chat/entities/chat.entity";
import { HttpException } from "@nestjs/common";
import { AchieveGateway } from "src/achieve/gateways/achieve.gateway";
import { AppGateway } from "src/app.gateway";
import { User } from "src/user/entities/user.entity";



@CommandHandler(CreateMessageCommand)
export class CreateMessageHandler implements ICommandHandler<CreateMessageCommand> {
    constructor(
        @InjectRepository(Message) private readonly message: Repository<Message>,
        @InjectRepository(Chat) private readonly chat: Repository<Chat>,
        @InjectRepository(User) private readonly user: Repository<User>,
        private mainGateway: AppGateway,
    ) {}

    async execute(command: CreateMessageCommand): Promise<any> {
        const chat = await this.chat.findOne({where: {id: command.createMessageDto.chatId}, relations: ['messages', 'users']})

        const user = await this.user.findOne({where: {id: command.createMessageDto.senderId}});
 
        if (!chat) {
            throw new HttpException('not found chat', 404);
        }

        const message = this.message.create({senderId: command.createMessageDto.senderId, text: command.createMessageDto.text})

        message.chatId = chat.id

        message.sender = `${user.first_name} ${user.last_name}`
        const createMessage = await this.message.save(message);

 

        chat.users.forEach(user => {
            this.mainGateway.sendToUser(`${user.id}`, 'SEND_MESSAGE', createMessage)            
        })
        return message;

    }
}