import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { UserService } from "../user/user.service";
import { Match, MatchDocument } from "./match.schema";
import { Swipe, SwipeDocument } from "./swipe.schema";

@Injectable()
export class MatchService {
  constructor(
    @InjectModel(Match.name) private matchModel: Model<MatchDocument>,
    @InjectModel(Swipe.name) private swipeModel: Model<SwipeDocument>,
    private userService: UserService,
  ) {}

  // Someone swiped right — creates a pending like
  async swipe(fromId: string, toId: string, action: string) {
    if (!Types.ObjectId.isValid(fromId) || !Types.ObjectId.isValid(toId)) {
      throw new BadRequestException("Invalid user ID");
    }
    if (fromId === toId) throw new BadRequestException("Cannot swipe yourself");

    const from = new Types.ObjectId(fromId);
    const to = new Types.ObjectId(toId);

    const existing = await this.swipeModel.findOne({ from, to });
    if (existing) return { matched: false, alreadySwiped: true };

    await this.swipeModel.create({ from, to, action });
    return { success: true, action };
  }

  // Get list of people who liked ME (pending, not yet accepted)
  async getLikesReceived(userId: string) {
    const likes = await this.swipeModel
      .find({
        to: new Types.ObjectId(userId),
        action: "like",
        accepted: { $exists: false }, // not yet responded to
      })
      .lean();

    const enriched = await Promise.all(
      likes.map(async (like) => {
        const from = await this.userService.findById(like.from.toString());
        if (!from) return null;
        return {
          likeId: like._id.toString(),
          fromUser: {
            id: from._id.toString(),
            name: from.name,
            age: from.age,
            bio: from.bio,
            gender: from.gender,
            personalityTraits: from.personalityTraits,
            interests: from.interests,
            hasPhoto: from.hasPhoto,
            relationshipGoal: from.relationshipGoal,
          },
          likedAt: (like as any).createdAt,
        };
      }),
    );

    return enriched.filter(Boolean);
  }

  // Accept or decline a like
  async respondToLike(userId: string, likeId: string, accept: boolean) {
    if (!Types.ObjectId.isValid(likeId)) {
      throw new BadRequestException("Invalid like ID");
    }

    const like = await this.swipeModel.findOne({
      _id: new Types.ObjectId(likeId),
      to: new Types.ObjectId(userId),
      action: "like",
    });

    if (!like) throw new BadRequestException("Like not found");

    if (!accept) {
      // Declined — mark it so it doesn't show again
      await this.swipeModel.findByIdAndUpdate(likeId, { accepted: false });
      return { matched: false };
    }

    // Accepted — create a match
    await this.swipeModel.findByIdAndUpdate(likeId, { accepted: true });

    const existing = await this.matchModel.findOne({
      $or: [
        { user1: like.from, user2: like.to },
        { user1: like.to, user2: like.from },
      ],
    });
    if (existing) return { matched: true, matchId: existing._id.toString() };

    const match = await this.matchModel.create({
      user1: like.from,
      user2: like.to,
    });

    return { matched: true, matchId: match._id.toString() };
  }

  // Get all confirmed matches
  async getMatches(userId: string) {
    const matches = await this.matchModel
      .find({
        $or: [
          { user1: new Types.ObjectId(userId) },
          { user2: new Types.ObjectId(userId) },
        ],
      })
      .lean();

    const enriched = await Promise.all(
      matches.map(async (m) => {
        const otherId =
          m.user1.toString() === userId
            ? m.user2.toString()
            : m.user1.toString();

        const other = await this.userService.findById(otherId);
        if (!other) return null;

        return {
          id: m._id.toString(),
          matchedAt: (m as any).createdAt,
          isPhotoUnlocked: m.isPhotoUnlocked,
          matchedUser: {
            id: other._id.toString(),
            name: other.name,
            age: other.age,
            bio: other.bio,
            gender: other.gender,
            personalityTraits: other.personalityTraits,
            interests: other.interests,
            hasPhoto: other.hasPhoto,
          },
        };
      }),
    );

    return enriched.filter(Boolean);
  }
}
