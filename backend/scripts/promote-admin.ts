import { PrismaClient } from "@prisma/client";

// Unit 5 (BR-ADMIN-03): admin accounts are promoted via this CLI script only —
// there is no self-service or API promotion path.
//
// Usage: npm run promote-admin -- someone@example.com

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2]?.toLowerCase();
  if (!email) {
    console.error("Usage: npm run promote-admin -- <email>");
    process.exit(1);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`Error: no user found with email "${email}"`);
    process.exit(1);
  }

  if (user.role === "ADMIN") {
    console.log(`${email} is already an ADMIN — nothing to do.`);
    return;
  }

  await prisma.user.update({
    where: { email },
    data: { role: "ADMIN" },
  });
  console.log(`Promoted ${email} to ADMIN.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());