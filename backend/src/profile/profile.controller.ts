import {
  Body,
  Controller,
  Get,
  Patch,
  Req,
  UseGuards,
} from "@nestjs/common";
import { profileSchema, type ProfileInput } from "shared-validation";
import { JwtAuthGuard } from "../common/guards/jwt.guard";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { ProfileService } from "./profile.service";

interface AuthenticatedRequest {
  user: { sub: string; email: string; role: string };
}

@Controller("profile")
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  // Full onboarding submission — all fields required (BR-PROF-01..08).
  @Patch("onboard")
  onboard(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(profileSchema)) body: ProfileInput,
  ) {
    return this.profileService.onboard(req.user.sub, body);
  }

  @Get("me")
  getMe(@Req() req: AuthenticatedRequest) {
    return this.profileService.getProfile(req.user.sub);
  }

  // BR-PROF-11: partial edit — submitted fields still validated individually.
  @Patch("me")
  updateMe(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(profileSchema.partial()))
    body: Partial<ProfileInput>,
  ) {
    return this.profileService.updateProfile(req.user.sub, body);
  }
}
