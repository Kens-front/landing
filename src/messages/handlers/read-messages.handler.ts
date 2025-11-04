import { CommandHandler, ICommandHandler } from "@nestjs/cqrs";
import { ReadMessagesCommand } from "../commands/read-messages.command";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Message } from "../entities/message.entity";
import { HttpException } from "@nestjs/common";



@CommandHandler(ReadMessagesCommand)
export class ReadMessagesHandler implements ICommandHandler<ReadMessagesCommand> {
    constructor(@InjectRepository(Message) private readonly message: Repository<Message>) {}


    async execute(command: ReadMessagesCommand): Promise<any> {
        const messages = await this.message.update( {id: In(command.messageIds)}, {isRead: true});
        return messages;
    }
}