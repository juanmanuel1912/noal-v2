import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";

// BR-ADMIN-01/10: runs AFTER JwtAuthGuard (which sets request.user from the
// verified JWT). A valid but non-admin token gets 403 Forbidden, not 401 —
// the caller IS authenticated, just not authorized.
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    if (request.user?.role !== "ADMIN") {
      throw new ForbiddenException("Admin access required");
    }
    return true;
  }
}