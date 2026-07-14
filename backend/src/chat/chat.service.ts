import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { Message, MessageDocument } from "./message.schema";

@Injectable()
export class ChatService {
  constructor(
    @InjectModel(Message.name) private messageModel: Model<MessageDocument>,
  ) {}

  async getMessages(matchId: string): Promise<any[]> {
    const messages = await this.messageModel
      .find({ matchId: new Types.ObjectId(matchId) })
      .sort({ createdAt: 1 })
      .lean();

    return messages.map((m) => ({
      id: m._id.toString(),
      matchId: m.matchId.toString(),
      senderId: m.senderId.toString(),
      text: m.text,
      seen: m.seen,
      createdAt: (m as any).createdAt,
    }));
  }

  async createMessage(
    matchId: string,
    senderId: string,
    text: string,
  ): Promise<any> {
    const msg = await this.messageModel.create({
      matchId: new Types.ObjectId(matchId),
      senderId: new Types.ObjectId(senderId),
      text,
    });

    return {
      id: msg._id.toString(),
      matchId: msg.matchId.toString(),
      senderId: msg.senderId.toString(),
      text: msg.text,
      seen: msg.seen,
      createdAt: (msg as any).createdAt,
    };
  }

  async markSeen(matchId: string, userId: string): Promise<void> {
    await this.messageModel.updateMany(
      {
        matchId: new Types.ObjectId(matchId),
        senderId: { $ne: new Types.ObjectId(userId) },
        seen: false,
      },
      { seen: true },
    );
  }
}
