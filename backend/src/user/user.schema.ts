import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true })
  phone!: string;

  @Prop({ default: "" })
  name!: string;

  @Prop({ default: 0 })
  age!: number;

  @Prop({ default: "" })
  gender!: string;

  @Prop({ default: "" })
  bio!: string;

  @Prop({ default: "" })
  relationshipGoal!: string;

  @Prop({ type: [String], default: [] })
  personalityTraits!: string[];

  @Prop({ type: [String], default: [] })
  interests!: string[];

  @Prop({ default: false })
  hasPhoto!: boolean;

  @Prop({ default: "" })
  photoKey!: string;

  @Prop({ default: "" })
  location!: string;

  @Prop({ default: false })
  isOnboarded!: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);
