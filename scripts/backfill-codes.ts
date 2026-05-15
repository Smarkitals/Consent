import { PrismaClient } from "@prisma/client";
import { ensureAllClientsHaveCodes } from "../src/lib/client-code";
import { ensureAllEngagementsHaveCodes } from "../src/lib/engagement-code";

const prisma = new PrismaClient();

async function main() {
  await ensureAllClientsHaveCodes();
  await ensureAllEngagementsHaveCodes();
  // eslint-disable-next-line no-console
  console.log("Backfilled client and engagement codes.");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
