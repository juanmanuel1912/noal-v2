import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Request,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "../common/guards/jwt.guard";
import { MatchService } from "./match.service";

@Controller("match")
export class MatchController {
  constructor(private matchService: MatchService) {}

  @UseGuards(JwtAuthGuard)
  @Post("swipe")
  swipe(@Request() req: any, @Body() body: any) {
    return this.matchService.swipe(
      req.user.sub,
      body.targetUserId,
      body.action,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get("likes")
  getLikes(@Request() req: any) {
    return this.matchService.getLikesReceived(req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post("likes/:likeId/respond")
  respond(
    @Request() req: any,
    @Param("likeId") likeId: string,
    @Body() body: any,
  ) {
    return this.matchService.respondToLike(req.user.sub, likeId, body.accept);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  getMatches(@Request() req: any) {
    return this.matchService.getMatches(req.user.sub);
  }
}
