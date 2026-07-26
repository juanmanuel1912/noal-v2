import { Controller, Get, HttpCode, Param, Post, UseGuards } from "@nestjs/common";
import { AdminGuard } from "../common/guards/admin.guard";
import { JwtAuthGuard } from "../common/guards/jwt.guard";
import { AdminService } from "./admin.service";

// BR-ADMIN-01: every /admin/* route requires a valid JWT (JwtAuthGuard, 401)
// AND role === 'ADMIN' (AdminGuard, 403). Guards run in declaration order.
@Controller("admin")
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get("stats")
  stats() {
    return this.adminService.getStats();
  }

  @Get("users")
  users() {
    return this.adminService.listUsers();
  }

  @Post("users/:id/suspend")
  @HttpCode(200)
  suspend(@Param("id") id: string) {
    return this.adminService.suspendUser(id);
  }

  @Post("users/:id/unsuspend")
  @HttpCode(200)
  unsuspend(@Param("id") id: string) {
    return this.adminService.unsuspendUser(id);
  }

  @Get("invitations")
  invitations() {
    return this.adminService.listInvitations();
  }

  @Get("reports")
  reports() {
    return this.adminService.getReports();
  }
}