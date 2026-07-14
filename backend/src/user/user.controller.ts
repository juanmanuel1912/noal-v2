import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Request,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "../common/guards/jwt.guard";
import { UserService } from "./user.service";

@Controller("user")
export class UserController {
  constructor(private userService: UserService) {}

  @UseGuards(JwtAuthGuard)
  @Post("onboard")
  async onboard(@Request() req: any, @Body() body: any) {
    console.log("Onboard payload:", JSON.stringify(body, null, 2));
    console.log("User ID:", req.user.sub);

    const age = parseInt(String(body.age), 10);
    if (!body.name || isNaN(age)) {
      throw new BadRequestException("name and age are required");
    }

    const result = await this.userService.updateUser(req.user.sub, {
      name: String(body.name).trim(),
      age,
      gender: String(body.gender || ""),
      bio: String(body.bio || ""),
      relationshipGoal: String(body.relationshipGoal || ""),
      personalityTraits: Array.isArray(body.personalityTraits)
        ? body.personalityTraits
        : [],
      interests: Array.isArray(body.interests) ? body.interests : [],
      isOnboarded: true,
    });

    console.log("Saved:", result?.name, result?.age);
    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  async getMe(@Request() req: any) {
    return this.userService.findById(req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Get("discover")
  async discover(@Request() req: any) {
    return this.userService.getDiscoverProfiles(req.user.sub);
  }
}
