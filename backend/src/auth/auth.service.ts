import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { UserService } from "../user/user.service";
import { Otp, OtpDocument } from "./otp.schema";

// Fixed test account for QA — always accepts this OTP, no SMS/log lookup needed
const TEST_PHONE = "+51999999999";
const TEST_OTP_CODE = "123456";

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(Otp.name) private otpModel: Model<OtpDocument>,
    private userService: UserService,
    private jwtService: JwtService,
  ) {}

  async sendOtp(phone: string): Promise<{ message: string }> {
    // Delete any existing OTPs for this phone
    await this.otpModel.deleteMany({ phone });

    const isTestAccount = phone === TEST_PHONE;
    const code = isTestAccount
      ? TEST_OTP_CODE
      : Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    await this.otpModel.create({ phone, code, expiresAt });

    // In dev — just log it. In prod swap with Twilio/MSG91
    console.log(`\n📱 OTP for ${phone}: ${code}\n`);

    return { message: "OTP sent successfully" };
  }

  async verifyOtp(phone: string, code: string) {
    const otp = await this.otpModel.findOne({
      phone,
      code,
      used: false,
      expiresAt: { $gt: new Date() },
    });

    if (!otp) {
      throw new BadRequestException("Invalid or expired OTP");
    }

    // Mark OTP as used
    otp.used = true;
    await otp.save();

    // Find or create user
    let user = await this.userService.findByPhone(phone);
    const isNewUser = !user;

    if (!user) {
      user = await this.userService.createUser(phone);
    }

    const payload = { sub: user._id.toString(), phone: user.phone };
    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, { expiresIn: "30d" });

    return {
      accessToken,
      refreshToken,
      isNewUser,
      isOnboarded: user.isOnboarded,
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken);
      const user = await this.userService.findById(payload.sub);
      if (!user) throw new UnauthorizedException();

      const newPayload = { sub: user._id.toString(), phone: user.phone };
      return {
        accessToken: this.jwtService.sign(newPayload),
      };
    } catch {
      throw new UnauthorizedException("Invalid refresh token");
    }
  }
}
