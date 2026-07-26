import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AdminModule } from "./admin/admin.module";
import { AuthModule } from "./auth/auth.module";
import { PrismaModule } from "./common/prisma.module";
import { InvitationModule } from "./invitation/invitation.module";
import { MatchModule } from "./match/match.module";
import { ProfileModule } from "./profile/profile.module";
import { RestaurantModule } from "./restaurant/restaurant.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    ProfileModule,
    RestaurantModule,
    InvitationModule,
    MatchModule,
    AdminModule,
  ],
})
export class AppModule {}
