import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { z } from "zod";
import { JwtAuthGuard } from "../common/guards/jwt.guard";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { MatchService } from "./match.service";

interface AuthenticatedRequest {
  user: { sub: string; email: string; role: string };
}

// Body of POST /requests/:id/respond (backend-only, so defined here rather
// than in shared-validation — same convention as invitation's select).
const respondSchema = z.object({
  accept: z.boolean({ required_error: "accept is required" }),
});
type RespondInput = z.infer<typeof respondSchema>;

// Post-Date Reviews (BR-REVIEW-12): body of POST /matches/:id/review — same
// backend-only convention as respondSchema above.
const submitReviewSchema = z.object({
  rating: z.enum(["BAD", "NORMAL", "EXCELLENT"], {
    required_error: "rating is required",
    invalid_type_error: "rating must be one of BAD, NORMAL, EXCELLENT",
  }),
});
type SubmitReviewInput = z.infer<typeof submitReviewSchema>;

// Root-level controller: this unit spans two path roots
// (/requests/:id/respond and /matches/*).
@Controller()
@UseGuards(JwtAuthGuard)
export class MatchController {
  constructor(private readonly matchService: MatchService) {}

  // Selected participant accepts/rejects (BR-MATCH-01..05).
  @Post("requests/:id/respond")
  @HttpCode(200)
  respond(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(respondSchema)) body: RespondInput,
  ) {
    return this.matchService.respond(id, req.user.sub, body.accept);
  }

  // Static route must precede ":id".
  @Get("matches/mine")
  mine(@Req() req: AuthenticatedRequest) {
    return this.matchService.getMyMatches(req.user.sub);
  }

  @Get("matches/:id")
  detail(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.matchService.getMatch(id, req.user.sub);
  }

  // Post-Date Reviews (BR-REVIEW-01..12): either participant rates the other
  // once the match's invitation reads as FINISHED.
  @Post("matches/:id/review")
  submitReview(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(submitReviewSchema)) body: SubmitReviewInput,
  ) {
    return this.matchService.submitReview(id, req.user.sub, body.rating);
  }
}