import { SubscribeMessage, WebSocketGateway, WebSocketServer, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, Logger } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
 

@Injectable()
@WebSocketGateway({
  cors: { origin: '*' }, // Настрой cors для Vue (замени '*' на твой домен в продакшене)
})
export class AchievementsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private logger = new Logger('AchievementsGateway');

  // Храним соответствие userId и socketId для отправки уведомлений конкретному пользователю
  private userSocketMap = new Map<string, string>();

  constructor(private readonly commandBus: CommandBus) {}

  handleConnection(client: Socket) {
    const userId = client.handshake.query.userId as string; // Предполагаем, что userId передается при подключении
    if (userId) {
      console.log('id', userId);
      this.userSocketMap.set(userId, client.id);
      this.logger.log(`User ${userId} connected with socket ${client.id}`);
    }
  }

  handleDisconnect(client: Socket) {
    const userId = Array.from(this.userSocketMap.entries())
      .find(([_, socketId]) => socketId === client.id)?.[0];
    if (userId) {
      this.userSocketMap.delete(userId);
      this.logger.log(`User ${userId} disconnected`);
    }
  }

  // Метод для отправки уведомления об ачивке
  async notifyAchievementAwarded(userId: string, achievementTitle: string) {
    const socketId = this.userSocketMap.get(userId);
    if (socketId) {
      this.server.to(socketId).emit('achievementAwarded123', {
        title: achievementTitle,
        timestamp: new Date().toISOString(),
      });
      this.logger.log(`Notified user ${userId} about achievement: ${achievementTitle}`);
    }
  }
 
}