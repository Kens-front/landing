import { IQueryHandler, QueryHandler } from "@nestjs/cqrs";
import { GetChatsByUserId } from "../queries/get-chats-by-user-id.query";
import { InjectRepository } from "@nestjs/typeorm";
import { Chat } from "../entities/chat.entity";
import { In, Repository } from "typeorm";
import { User } from "src/user/entities/user.entity";





@QueryHandler(GetChatsByUserId)
export class GetChatsByUserIdHandler implements IQueryHandler<GetChatsByUserId> {
    constructor(
        @InjectRepository(Chat) private readonly chat: Repository<Chat>,
        @InjectRepository(User) private readonly user: Repository<User>
    ) {}

    async execute(query: GetChatsByUserId): Promise<any []> {
        const chatIds = await this.chat
        .createQueryBuilder('chat')
        .innerJoin('chat.users', 'user')
        .where('user.id = :userId', { userId: query.userId })
        .select('chat.id')
        .getRawMany()
        .then(rows => rows.map(row => row.chat_id)); // или row["chat.id"], зависит от БД
    
      if (chatIds.length === 0) {
        return [];
      }
    
      // Шаг 2: Загрузить чаты по этим ID с полными relations
      const chats = await this.chat.find({
        where: { id: In(chatIds) },
        relations: ['users', 'messages'], // убедитесь, что messages тоже загружены
      });
    
      // Добавляем last_message, как у вас было
      return chats.map(chat => ({
        ...chat,
        users: chat.users.map(user => ({id: user.id, first_name: user.first_name, last_name: user.last_name})),
        messages: chat.messages.length,
        unreadMessages: chat.messages.filter(message => !message.isRead).length,
        last_message: chat.messages.length > 0 
          ? chat.messages[chat.messages.length - 1].text 
          : 'Начните диалог!)',
      }));
    }
}