import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, Types } from "mongoose";

export type SwipeDocument = Swipe & Document;

@Schema({ timestamps: true })
export class Swipe {
  @Prop({ type: Types.ObjectId, ref: "User", required: true })
  from!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: "User", required: true })
  to!: Types.ObjectId;

  @Prop({ enum: ["like", "pass"], required: true })
  action!: string;

  @Prop({ type: Boolean })
  accepted?: boolean; // undefined = pending, true = accepted, false = declined
}

export const SwipeSchema = SchemaFactory.createForClass(Swipe);
