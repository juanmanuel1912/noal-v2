"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const LIMA_RESTAURANTS = [
    {
        name: "Maido",
        address: "Calle San Martín 399, Miraflores, Lima",
        latitude: -12.1223,
        longitude: -77.0301,
        placeId: "ChIJmock-maido-miraflores-0001",
    },
    {
        name: "Central",
        address: "Av. Pedro de Osma 301, Barranco, Lima",
        latitude: -12.1497,
        longitude: -77.0219,
        placeId: "ChIJmock-central-barranco-0002",
    },
    {
        name: "Isolina Taberna Peruana",
        address: "Av. San Martín 101, Barranco, Lima",
        latitude: -12.1449,
        longitude: -77.0217,
        placeId: "ChIJmock-isolina-barranco-0003",
    },
    {
        name: "La Mar Cebichería",
        address: "Av. La Mar 770, Miraflores, Lima",
        latitude: -12.1108,
        longitude: -77.0448,
        placeId: "ChIJmock-lamar-miraflores-0004",
    },
    {
        name: "Astrid y Gastón",
        address: "Av. Paz Soldán 290, San Isidro, Lima",
        latitude: -12.0975,
        longitude: -77.0364,
        placeId: "ChIJmock-astridgaston-sanisidro-0005",
    },
    {
        name: "Panchita",
        address: "Calle 2 de Mayo 298, Miraflores, Lima",
        latitude: -12.118,
        longitude: -77.033,
        placeId: "ChIJmock-panchita-miraflores-0006",
    },
    {
        name: "El Mercado",
        address: "Hipólito Unanue 203, Miraflores, Lima",
        latitude: -12.113,
        longitude: -77.0429,
        placeId: "ChIJmock-elmercado-miraflores-0007",
    },
    {
        name: "Osaka San Isidro",
        address: "Av. Pardo y Aliaga 660, San Isidro, Lima",
        latitude: -12.0983,
        longitude: -77.0248,
        placeId: "ChIJmock-osaka-sanisidro-0008",
    },
];
async function main() {
    for (const restaurant of LIMA_RESTAURANTS) {
        await prisma.restaurant.upsert({
            where: { placeId: restaurant.placeId },
            update: restaurant,
            create: restaurant,
        });
    }
    const count = await prisma.restaurant.count();
    console.log(`Seeded restaurants. Total in DB: ${count}`);
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(() => prisma.$disconnect());
//# sourceMappingURL=seed.js.map