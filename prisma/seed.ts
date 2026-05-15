import { PrismaClient, UserRole } from "@prisma/client";
import { buildPlaceholderFields } from "../src/lib/agreement-template/engine";
import { ITR_ENGAGEMENT_TEMPLATE_BODY } from "../src/lib/agreement-template/seed-bodies";
import { ensureAllClientsHaveCodes } from "../src/lib/client-code";
import { ensureAllEngagementsHaveCodes } from "../src/lib/engagement-code";

const prisma = new PrismaClient();

async function main() {
  const email = "admin@smarkitals.in";

  const itrFields = buildPlaceholderFields(ITR_ENGAGEMENT_TEMPLATE_BODY);
  await prisma.agreementTemplate.upsert({
    where: { id: "seed-itr-engagement-v1" },
    create: {
      id: "seed-itr-engagement-v1",
      templateName: "Income Tax Return Filing Engagement Letter",
      templateType: "ITR_ENGAGEMENT",
      templateVersion: 1,
      templateBody: ITR_ENGAGEMENT_TEMPLATE_BODY,
      placeholders: itrFields,
      isActive: true,
    },
    update: {
      templateBody: ITR_ENGAGEMENT_TEMPLATE_BODY,
      placeholders: itrFields,
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      passwordHash: null,
      name: "Sanket Kulshrestha",
      fullName: "Sanket Kulshrestha",
      designation: "Managing Partner, Smarkitals Strategist LLP",
      role: UserRole.ADMIN,
    },
    update: {
      passwordHash: null,
      name: "Sanket Kulshrestha",
      fullName: "Sanket Kulshrestha",
      designation: "Managing Partner, Smarkitals Strategist LLP",
      role: UserRole.ADMIN,
    },
  });

  await ensureAllClientsHaveCodes();
  await ensureAllEngagementsHaveCodes();

  // eslint-disable-next-line no-console
  console.log(
    `Seeded: agreement template (ITR_ENGAGEMENT v1), staff row ${email} (ADMIN), client/engagement codes backfilled. Add matching Supabase Auth user to sign in.`
  );
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
