import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Types } from "mongoose";

export type MessageDocument = Message & Document;

@Schema({ timestamps: true })
export class Message {
  @Prop({ type: Types.ObjectId, ref: "Match", required: true })
  matchId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: "User", required: true })
  senderId!: Types.ObjectId;

  @Prop({ required: true })
  text!: string;

  @Prop({ default: false })
  seen!: boolean;
}

export const MessageSchema = SchemaFactory.createForClass(Message);
