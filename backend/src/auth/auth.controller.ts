import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
} from "@nestjs/common";
import {
  loginSchema,
  registrationSchema,
  type LoginInput,
  type RegistrationInput,
} from "shared-validation";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  register(
    @Body(new ZodValidationPipe(registrationSchema)) body: RegistrationInput,
  ) {
    return this.authService.register(body.email, body.password);
  }

  @Post("login")
  @HttpCode(200)
  login(@Body(new ZodValidationPipe(loginSchema)) body: LoginInput) {
    return this.authService.login(body.email, body.password);
  }

  @Post("refresh")
  @HttpCode(200)
  refresh(@Body() body: { refreshToken?: string }) {
    if (!body?.refreshToken || typeof body.refreshToken !== "string") {
      throw new BadRequestException("refreshToken is required");
    }
    return this.authService.refreshToken(body.refreshToken);
  }
}
