import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Types } from "mongoose";

export type MatchDocument = Match & Document;

@Schema({ timestamps: true })
export class Match {
  @Prop({ type: Types.ObjectId, ref: "User", required: true })
  user1!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: "User", required: true })
  user2!: Types.ObjectId;

  @Prop({ default: false })
  isPhotoUnlocked!: boolean;
}

export const MatchSchema = SchemaFactory.createForClass(Match);
