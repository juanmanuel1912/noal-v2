import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import {
  InvitationController,
  RequestController,
  UsersController,
} from "./invitation.controller";
import { InvitationService } from "./invitation.service";

@Module({
  imports: [
    // JwtAuthGuard needs JwtService; registered the same way ProfileModule
    // does (same JWT_SECRET) since AuthModule doesn't export its JwtModule.
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>("JWT_SECRET"),
      }),
    }),
  ],
  controllers: [InvitationController, RequestController, UsersController],
  providers: [InvitationService],
})
export class InvitationModule {}