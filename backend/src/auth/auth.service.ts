import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService, JwtSignOptions } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { PrismaService } from "../common/prisma.service";

const BCRYPT_COST = 10; // BR-AUTH-04
const ACCESS_TOKEN_TTL = "7d" as const; // BR-AUTH-06
const REFRESH_TOKEN_TTL = "30d" as const; // BR-AUTH-06
// BR-AUTH-05 / BR-AUTH-14: same generic message for "email not found" and "wrong password".
const INVALID_CREDENTIALS_MESSAGE = "Invalid email or password";

export interface AuthUser {
  id: string;
  email: string;
  role: string;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(email: string, password: string): Promise<AuthResult> {
    const normalizedEmail = email.toLowerCase(); // BR-AUTH-02

    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      // BR-AUTH-12: registration CAN be specific (no enumeration concern here).
      throw new ConflictException("Email already registered");
    }

    const hash = await bcrypt.hash(password, BCRYPT_COST); // BR-AUTH-04
    const user = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hash,
        role: "USER", // BR-AUTH-11: self-registration never creates admins.
      },
    });

    return this.buildAuthResult(user);
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const normalizedEmail = email.toLowerCase(); // BR-AUTH-02

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    // BR-AUTH-05: compare against a dummy hash when the user doesn't exist so
    // both paths do a bcrypt comparison and return the identical error.
    const hashToCheck =
      user?.password ??
      "$2b$10$C6UzMDM.H6dfI/f/IKcEeO7ZBlLSSdmrjzGH1L1KDRBz4Kq3oyW2a";
    const passwordMatches = await bcrypt.compare(password, hashToCheck);

    if (!user || !passwordMatches) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    // BR-ADMIN-04 (Unit 5): a suspended user cannot log in. Checked AFTER
    // password verification, with a deliberately distinct message — the
    // caller proved they own the account, so this is not an enumeration risk.
    if (user.suspended) {
      throw new UnauthorizedException("Account suspended");
    }

    return this.buildAuthResult(user);
  }

  async refreshToken(refreshToken: string): Promise<{ accessToken: string }> {
    let payload: { sub: string; email: string; role: string };
    try {
      payload = this.jwtService.verify(refreshToken);
    } catch {
      // BR-AUTH-15: invalid or expired refresh token.
      throw new UnauthorizedException("Invalid or expired refresh token");
    }

    // BR-AUTH-07: no rotation — only a new access token is issued.
    const accessToken = this.signToken(
      { sub: payload.sub, email: payload.email, role: payload.role },
      ACCESS_TOKEN_TTL,
    );
    return { accessToken };
  }

  private buildAuthResult(user: {
    id: string;
    email: string;
    role: string;
  }): AuthResult {
    // BR-AUTH-08: payload is { sub, email, role } — nothing sensitive.
    const payload = { sub: user.id, email: user.email, role: user.role };
    return {
      accessToken: this.signToken(payload, ACCESS_TOKEN_TTL),
      refreshToken: this.signToken(payload, REFRESH_TOKEN_TTL),
      // BR-AUTH-04: never return the password hash.
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  private signToken(
    payload: { sub: string; email: string; role: string },
    expiresIn: JwtSignOptions["expiresIn"],
  ): string {
    return this.jwtService.sign(payload, { expiresIn });
  }
}
