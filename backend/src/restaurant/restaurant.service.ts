import { Injectable } from "@nestjs/common";
import { haversineDistanceKm, roundKm } from "../common/geo";
import { PrismaService } from "../common/prisma.service";

// Mock restaurant data (seeded Lima, Perú restaurants) — no live Places API.
// "Nearby" just means "closest first" for the small seeded dataset.
@Injectable()
export class RestaurantService {
  constructor(private readonly prisma: PrismaService) {}

  // Returns ALL restaurants sorted by distance from the given origin.
  // If lat/lng weren't supplied, falls back to the authenticated user's
  // stored profile coordinates (the primary source per Unit 2).
  async getNearby(userId: string, lat?: number, lng?: number) {
    let origin: { latitude: number; longitude: number } | null = null;
    if (lat !== undefined && lng !== undefined) {
      origin = { latitude: lat, longitude: lng };
    } else {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { latitude: true, longitude: true },
      });
      if (user?.latitude != null && user?.longitude != null) {
        origin = { latitude: user.latitude, longitude: user.longitude };
      }
    }

    const restaurants = await this.prisma.restaurant.findMany();
    const withDistance = restaurants.map((r) => ({
      id: r.id,
      name: r.name,
      address: r.address,
      latitude: r.latitude,
      longitude: r.longitude,
      distanceKm:
        origin === null
          ? null
          : roundKm(
              haversineDistanceKm(
                origin.latitude,
                origin.longitude,
                r.latitude,
                r.longitude,
              ),
            ),
    }));

    withDistance.sort(
      (a, b) =>
        (a.distanceKm ?? Number.POSITIVE_INFINITY) -
          (b.distanceKm ?? Number.POSITIVE_INFINITY) ||
        a.name.localeCompare(b.name),
    );
    return withDistance;
  }
}