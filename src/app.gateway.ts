// src/gateway/main.gateway.ts
import { WebSocketGateway, WebSocketServer, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Global, Injectable } from '@nestjs/common';

@Global()
@Injectable()
@WebSocketGateway({ cors: true })
export class AppGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // Хранилище: userId → socketId (или наоборот)
  private userSockets = new Map<string, string>();

  async handleConnection(client: Socket) {
    const userId = client.handshake.query.userId as string;
    if (!userId) {
      client.disconnect(true);
      return;
    }

    client.data.userId = userId;
    this.userSockets.set(userId, client.id);
    client.join(`user:${userId}`);
    console.log(`User ${userId} connected`);
  }

  handleDisconnect(client: Socket) {
    const userId = client.data.userId;
    if (userId) {
      this.userSockets.delete(userId);
    }
  }

  // Утилита для отправки сообщения пользователю из любого сервиса
  sendToUser(userId: string, event: string, payload: any) {
    const socketId = this.userSockets.get(userId);
    if (socketId) {
      console.log(socketId);
      this.server.to(socketId).emit(event, payload);
    }
  }

  // Утилита для broadcast в комнату
  broadcastToRoom(room: string, event: string, payload: any) {
    this.server.to(room).emit(event, payload);
  }
}