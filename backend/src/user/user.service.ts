import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { User, UserDocument } from "./user.schema";

@Injectable()
export class UserService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async findByPhone(phone: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ phone });
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id);
  }

  async createUser(phone: string): Promise<UserDocument> {
    const user = new this.userModel({ phone });
    return user.save();
  }

  async updateUser(
    id: string,
    data: Partial<User>,
  ): Promise<UserDocument | null> {
    return this.userModel
      .findByIdAndUpdate(
        id,
        { $set: data },
        { new: true, runValidators: false, returnDocument: "after" },
      )
      .exec();
  }

  async getDiscoverProfiles(currentUserId: string): Promise<any[]> {
    const users = await this.userModel
      .find({
        _id: { $ne: new Types.ObjectId(currentUserId) },
        isOnboarded: true,
        name: { $ne: "" },
      })
      .select("-phone -photoKey -__v")
      .limit(20)
      .lean();

    return users.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      age: u.age,
      gender: u.gender,
      bio: u.bio,
      location: u.location, // ← add this
      relationshipGoal: u.relationshipGoal,
      personalityTraits: u.personalityTraits,
      interests: u.interests,
      hasPhoto: u.hasPhoto,
    }));
  }
}
