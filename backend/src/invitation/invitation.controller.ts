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
import { invitationSchema, type InvitationInput } from "shared-validation";
import { z } from "zod";
import { JwtAuthGuard } from "../common/guards/jwt.guard";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { InvitationService } from "./invitation.service";

interface AuthenticatedRequest {
  user: { sub: string; email: string; role: string };
}

// Body of POST /invitations/:id/select (backend-only, so defined here rather
// than in shared-validation).
const selectRequestSchema = z.object({
  requestId: z.string().min(1, "requestId is required"),
});
type SelectRequestInput = z.infer<typeof selectRequestSchema>;

@Controller("invitations")
@UseGuards(JwtAuthGuard)
export class InvitationController {
  constructor(private readonly invitationService: InvitationService) {}

  // Create — validated by the shared invitationSchema (BR-INV-01..04).
  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(invitationSchema)) body: InvitationInput,
  ) {
    return this.invitationService.create(req.user.sub, body);
  }

  // Discovery feed (BR-INV-11). Static routes must precede ":id".
  @Get("available")
  available(@Req() req: AuthenticatedRequest) {
    return this.invitationService.getAvailable(req.user.sub);
  }

  @Get("mine")
  mine(@Req() req: AuthenticatedRequest) {
    return this.invitationService.getMine(req.user.sub);
  }

  @Get(":id")
  detail(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.invitationService.getById(id, req.user.sub);
  }

  // Request to join (BR-INV-06/07/13/14/17/18/19).
  @Post(":id/requests")
  requestToJoin(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.invitationService.requestToJoin(id, req.user.sub);
  }

  // Owner-only pending requests list.
  @Get(":id/requests")
  requests(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.invitationService.getRequests(id, req.user.sub);
  }

  // Owner selects a participant (BR-INV-08/20).
  @Post(":id/select")
  @HttpCode(200)
  select(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(selectRequestSchema)) body: SelectRequestInput,
  ) {
    return this.invitationService.selectRequest(id, req.user.sub, body.requestId);
  }

  // Owner cancels (BR-INV-12/21).
  @Post(":id/cancel")
  @HttpCode(200)
  cancel(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.invitationService.cancel(id, req.user.sub);
  }
}

// Requester-side routes live under the /requests root, outside the
// /invitations prefix, so they get their own controller class in the same
// Invitation domain (match's /requests/:id/respond follows the same
// root-level convention).
@Controller("requests")
@UseGuards(JwtAuthGuard)
export class RequestController {
  constructor(private readonly invitationService: InvitationService) {}

  // All requests made by the authenticated user, newest first.
  @Get("mine")
  mine(@Req() req: AuthenticatedRequest) {
    return this.invitationService.getMyRequests(req.user.sub);
  }
}

// Direct/Targeted Invitations (BR-DIRECT-08/09): "people" discovery feed,
// its own root-level controller since it's a /users route, not /invitations.
@Controller("users")
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly invitationService: InvitationService) {}

  @Get("open-to-invite")
  openToInvite(@Req() req: AuthenticatedRequest) {
    return this.invitationService.getOpenToInvite(req.user.sub);
  }
}