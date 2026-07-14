import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { UserModule } from "../user/user.module";
import { MatchController } from "./match.controller";
import { Match, MatchSchema } from "./match.schema";
import { MatchService } from "./match.service";
import { Swipe, SwipeSchema } from "./swipe.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Match.name, schema: MatchSchema },
      { name: Swipe.name, schema: SwipeSchema },
    ]),
    UserModule,
  ],
  providers: [MatchService],
  controllers: [MatchController],
  exports: [MatchService],
})
export class MatchModule {}
