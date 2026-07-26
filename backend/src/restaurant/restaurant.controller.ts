import {
  BadRequestException,
  Controller,
  Get,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "../common/guards/jwt.guard";
import { RestaurantService } from "./restaurant.service";

interface AuthenticatedRequest {
  user: { sub: string; email: string; role: string };
}

// Simple inline query-param parsing (a GET with two optional numbers
// doesn't need the full Zod pipe).
function parseCoordinate(
  value: string | undefined,
  name: string,
  min: number,
  max: number,
): number | undefined {
  if (value === undefined || value === "") return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new BadRequestException(
      `${name} must be a number between ${min} and ${max}`,
    );
  }
  return parsed;
}

@Controller("restaurants")
@UseGuards(JwtAuthGuard)
export class RestaurantController {
  constructor(private readonly restaurantService: RestaurantService) {}

  // GET /restaurants/nearby?lat=&lng= — lat/lng optional; when omitted the
  // service uses the caller's stored profile coordinates.
  @Get("nearby")
  nearby(
    @Req() req: AuthenticatedRequest,
    @Query("lat") lat?: string,
    @Query("lng") lng?: string,
  ) {
    const parsedLat = parseCoordinate(lat, "lat", -90, 90);
    const parsedLng = parseCoordinate(lng, "lng", -180, 180);
    if ((parsedLat === undefined) !== (parsedLng === undefined)) {
      throw new BadRequestException("lat and lng must be provided together");
    }
    return this.restaurantService.getNearby(req.user.sub, parsedLat, parsedLng);
  }
}