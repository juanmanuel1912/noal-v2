import { Injectable, NotFoundException } from "@nestjs/common";
import { computeAge, type ProfileInput } from "shared-validation";
import { PrismaService } from "../common/prisma.service";

// BR-PROF-08: photos are a fixed placeholder for the MVP — never user-uploaded.
export const PLACEHOLDER_PHOTO = "placeholder-avatar";

// Public profile shape: never expose email/password (privacy) or
// latitude/longitude (internal — kept in DB for later distance calculations).
function toPublicProfile(user: {
  id: string;
  name: string | null;
  birthDate: Date | null;
  gender: string | null;
  hobbies: string[];
  bio: string | null;
  city: string | null;
  photos: string[];
  profession: string | null;
  isOnboarded: boolean;
  openToInvite: boolean;
}) {
  return {
    id: user.id,
    name: user.name,
    // BR-PROF-09: age is always computed from birthDate at read time
    age: user.birthDate ? computeAge(user.birthDate) : null,
    gender: user.gender,
    hobbies: user.hobbies,
    bio: user.bio,
    city: user.city,
    photos: user.photos,
    profession: user.profession,
    isOnboarded: user.isOnboarded,
    // BR-DIRECT-01/02: opt-in flag, editable via PATCH /profile/me.
    openToInvite: user.openToInvite,
  };
}

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  // BR-PROF-10: isOnboarded flips to true only on a successful, validated
  // onboarding persist. Input is already validated by profileSchema.
  async onboard(userId: string, data: ProfileInput) {
    const { photos: _ignored, ...fields } = data;
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...fields,
        photos: [PLACEHOLDER_PHOTO], // BR-PROF-08: server-set constant
        isOnboarded: true,
      },
    });
    return toPublicProfile(user);
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return toPublicProfile(user);
  }

  // BR-PROF-11: partial update — only touch fields actually submitted.
  async updateProfile(userId: string, data: Partial<ProfileInput>) {
    const { photos: _ignored, ...fields } = data;
    const updateData = Object.fromEntries(
      Object.entries(fields).filter(([, value]) => value !== undefined),
    );
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    });
    return toPublicProfile(user);
  }
}
