import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { ReadMessagesCommand } from "../commands/read-messages.command";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Message, MESSAGE_STATUSES } from "../entities/message.entity";
import { HttpException } from "@nestjs/common";



@CommandHandler(ReadMessagesCommand)
export class ReadMessagesHandler implements ICommandHandler<ReadMessagesCommand> {
    constructor(@InjectRepository(Message) private readonly message: Repository<Message>) {}


    async execute(command: ReadMessagesCommand): Promise<any> {
        const readAt = new Date().toISOString();

        console.log(command)
        return this.message.createQueryBuilder('message')
        .update(Message)
        .set({
          readAt
        })
        .where('chatId = :chatId', { chatId: command.chatId})
        .andWhere('id <= :lastMessageId', { lastMessageId: command.lastMessageId })
        .andWhere('senderId != :userId', { userId: command.userId })
        .andWhere('readAt IS NULL')
        .execute()

        // return this.message.createQueryBuilder('message')
        //     .innerJoin('message.chat', 'chat')
        //     .where('chat.id = :chatId', { chatId: command.chatId})
        //     .andWhere('message.id <= :lastMessageId', { lastMessageId: command.lastMessageId })
        //     .andWhere('message.senderId != :userId', { userId: command.userId })
        //     .andWhere('message.readAt IS NULL')
        //     .getCount()
    }
}