import { NestFactory } from "@nestjs/core";
import "reflect-metadata";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: "*" });
  // No ValidationPipe — it was stripping the body
  await app.listen(3000);
  console.log("🚀 Backend running on http://localhost:3000");
}

bootstrap();
