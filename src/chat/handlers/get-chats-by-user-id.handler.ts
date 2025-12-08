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
        @InjectRepository(User) private readonly user: Repository<User>,
    ) {}

    async execute(query: GetChatsByUserId): Promise<any[]> {
        const chatIds = await this.chat
            .createQueryBuilder("chat")
            .innerJoin("chat.users", "user")
            .where("user.id = :userId", { userId: query.userId })
            .select("chat.id")
            .getRawMany()
            .then((rows) => rows.map((row) => row.chat_id));

        if (chatIds.length === 0) {
            return [];
        }

        const chats = await this.chat.find({
            where: { id: In(chatIds) },
            relations: ["users", "messages"],
        });

        return chats.map((chat) => {
            const sortedMessages = [...chat.messages].sort(
                (a, b) => (a.createdAt?.getTime?.() ?? 0) - (b.createdAt?.getTime?.() ?? 0),
            );
            const lastMessage = sortedMessages.length
                ? sortedMessages[sortedMessages.length - 1].text
                : "Начните диалог!)";

            return {
                ...chat,
                users: chat.users.map((user) => ({
                    id: user.id,
                    first_name: user.first_name,
                    last_name: user.last_name,
                })),
                messagesCount: chat.messages.length,
                messagesAll: chat.messages,
                unreadMessages: chat.messages.filter((message) => !message.isRead).length,
                last_message: lastMessage,
            };
        });
    }
}