import { Chat } from "src/chat/entities/chat.entity";
import { User } from "src/user/entities/user.entity";
import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity({name: 'message'})
export class Message {
    @PrimaryGeneratedColumn()
    id: number

    @Column()
    senderId: number

    
    @Column({nullable: true})
    sender: string

    @Column()
    text: string

    @ManyToOne(() => Chat, (chat) => chat.messages)
    chat: Message

    @Column()
    chatId: number

    @Column({default: false})
    isRead: boolean

    @CreateDateColumn({nullable: true, type: "timestamptz"})
    createdAt: Date; 
}
