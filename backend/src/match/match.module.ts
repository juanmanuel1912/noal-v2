import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { MatchController } from "./match.controller";
import { MatchService } from "./match.service";

@Module({
  imports: [
    // JwtAuthGuard needs JwtService; registered the same way the other
    // feature modules do (same JWT_SECRET) since AuthModule doesn't export
    // its JwtModule.
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>("JWT_SECRET"),
      }),
    }),
  ],
  controllers: [MatchController],
  providers: [MatchService],
})
export class MatchModule {}