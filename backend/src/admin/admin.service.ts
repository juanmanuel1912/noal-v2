import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../common/prisma.service";
// Read-only reuse of Unit 3's state computation (BR-INV-10/16) — the admin
// views report the same effective state the mobile app shows.
import { computeEffectiveState } from "../invitation/invitation.service";

export interface AdminStats {
  totalUsers: number;
  totalInvitations: number;
  totalMatches: number;
  scheduledDates: number;
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // BR-ADMIN-08: live counts on each request, no caching at this scale.
  async getStats(): Promise<AdminStats> {
    const now = new Date();
    const [totalUsers, totalInvitations, totalMatches, scheduledDates] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.invitation.count(),
        this.prisma.match.count(),
        // "Scheduled" = effective state CONFIRMED with a future date. Since
        // computeEffectiveState only downgrades CONFIRMED+past to FINISHED,
        // CONFIRMED-and-future is exactly the scheduled set.
        this.prisma.invitation.count({
          where: { state: "CONFIRMED", date: { gt: now } },
        }),
      ]);
    return { totalUsers, totalInvitations, totalMatches, scheduledDates };
  }

  async listUsers() {
    const users = await this.prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        city: true,
        role: true,
        suspended: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return users;
  }

  // BR-ADMIN-07/11/12: 404 if the user doesn't exist, 400 if target is ADMIN.
  async suspendUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException("User not found");
    if (user.role === "ADMIN") {
      throw new BadRequestException("Admin accounts cannot be suspended");
    }
    const updated = await this.prisma.user.update({
      where: { id },
      data: { suspended: true },
    });
    return { id: updated.id, suspended: updated.suspended };
  }

  // BR-ADMIN-06: suspension is reversible; no admin restriction needed here
  // (an admin can never be suspended in the first place).
  async unsuspendUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException("User not found");
    const updated = await this.prisma.user.update({
      where: { id },
      data: { suspended: false },
    });
    return { id: updated.id, suspended: updated.suspended };
  }

  async listInvitations() {
    const invitations = await this.prisma.invitation.findMany({
      include: {
        creator: { select: { name: true, email: true } },
        restaurant: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    // Read-only view: report the effective state without persisting the lazy
    // CONFIRMED->FINISHED transition (that stays the mobile read paths' job).
    return invitations.map((inv) => ({
      id: inv.id,
      creatorName: inv.creator.name ?? inv.creator.email,
      restaurantName: inv.restaurant.name,
      date: inv.date,
      state: computeEffectiveState(inv.state, inv.date),
    }));
  }

  // BR-ADMIN-09: currently suspended users only.
  async getReports() {
    const suspended = await this.prisma.user.findMany({
      where: { suspended: true },
      select: { id: true, name: true, email: true },
      orderBy: { createdAt: "desc" },
    });
    return suspended.map((u) => ({
      userId: u.id,
      name: u.name,
      email: u.email,
      suspended: true as const,
    }));
  }
}