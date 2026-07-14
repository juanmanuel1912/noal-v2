import { JwtService } from "@nestjs/jwt";
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { ChatService } from "./chat.service";

@WebSocketGateway({ cors: { origin: "*" } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  // socketId → userId
  private connectedUsers = new Map<string, string>();

  constructor(
    private chatService: ChatService,
    private jwtService: JwtService,
  ) {}

  async handleConnection(socket: Socket) {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        socket.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token);
      this.connectedUsers.set(socket.id, payload.sub);
      socket.data.userId = payload.sub;

      console.log(`User connected: ${payload.sub}`);
    } catch {
      socket.disconnect();
    }
  }

  handleDisconnect(socket: Socket) {
    this.connectedUsers.delete(socket.id);
    console.log(`Socket disconnected: ${socket.id}`);
  }

  @SubscribeMessage("join_room")
  handleJoinRoom(
    @MessageBody() data: { matchId: string },
    @ConnectedSocket() socket: Socket,
  ) {
    socket.join(data.matchId);
    console.log(`${socket.data.userId} joined room ${data.matchId}`);
  }

  @SubscribeMessage("leave_room")
  handleLeaveRoom(
    @MessageBody() data: { matchId: string },
    @ConnectedSocket() socket: Socket,
  ) {
    socket.leave(data.matchId);
  }

  @SubscribeMessage("send_message")
  async handleMessage(
    @MessageBody() data: { matchId: string; text: string },
    @ConnectedSocket() socket: Socket,
  ) {
    const senderId = socket.data.userId;
    if (!senderId || !data.matchId || !data.text?.trim()) return;

    const message = await this.chatService.createMessage(
      data.matchId,
      senderId,
      data.text.trim(),
    );

    // Broadcast to everyone in the room including sender
    this.server.to(data.matchId).emit("new_message", message);
  }

  @SubscribeMessage("mark_seen")
  async handleMarkSeen(
    @MessageBody() data: { matchId: string },
    @ConnectedSocket() socket: Socket,
  ) {
    const userId = socket.data.userId;
    if (!userId) return;
    await this.chatService.markSeen(data.matchId, userId);
    this.server
      .to(data.matchId)
      .emit("messages_seen", { matchId: data.matchId, userId });
  }
}
