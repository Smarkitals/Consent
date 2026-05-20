-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'STAFF');

-- CreateEnum
CREATE TYPE "EngagementStatus" AS ENUM ('DRAFT', 'SENT', 'AWAITING_APPROVAL', 'APPROVED', 'SUPERSEDED', 'REVOKED', 'EXPIRED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "OtpLogStatus" AS ENUM ('CREATED', 'SENT', 'VERIFIED', 'FAILED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "EmailOtpLogStatus" AS ENUM ('CREATED', 'SENT', 'VERIFIED', 'FAILED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "AgreementTemplateType" AS ENUM ('ITR_ENGAGEMENT', 'GST_ENGAGEMENT', 'BOOKKEEPING', 'ROC', 'CUSTOM');

-- CreateEnum
CREATE TYPE "ConsentEmailStatus" AS ENUM ('NOT_SENT', 'SENT', 'FAILED', 'TEST_MODE');

-- CreateTable
CREATE TABLE "AgreementTemplate" (
    "id" TEXT NOT NULL,
    "templateName" TEXT NOT NULL,
    "templateType" "AgreementTemplateType" NOT NULL,
    "templateVersion" INTEGER NOT NULL DEFAULT 1,
    "templateBody" TEXT NOT NULL,
    "placeholders" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AgreementTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "authUserId" TEXT,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "name" TEXT,
    "fullName" TEXT,
    "designation" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'STAFF',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Client" (
    "id" TEXT NOT NULL,
    "clientCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "pan" TEXT,
    "address" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItrEngagement" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "engagementCode" TEXT NOT NULL,
    "engagementKind" TEXT NOT NULL DEFAULT 'ITR',
    "storedTemplateType" "AgreementTemplateType",
    "assessmentYear" TEXT NOT NULL,
    "taxRegime" TEXT,
    "consentEmail" TEXT,
    "consentEmailStatus" "ConsentEmailStatus" NOT NULL DEFAULT 'NOT_SENT',
    "consentEmailSentAt" TIMESTAMP(3),
    "consentEmailError" TEXT,
    "sentByUserId" TEXT,
    "sentByEmail" TEXT,
    "sentByName" TEXT,
    "sentByDesignation" TEXT,
    "engagementReference" TEXT,
    "status" "EngagementStatus" NOT NULL DEFAULT 'DRAFT',
    "versionNumber" INTEGER NOT NULL DEFAULT 1,
    "supersedesId" TEXT,
    "supersededById" TEXT,
    "revokedAt" TIMESTAMP(3),
    "revokedReason" TEXT,
    "revokedByUserId" TEXT,
    "documentVersion" INTEGER NOT NULL DEFAULT 1,
    "approvalStatus" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "approvalLocked" BOOLEAN NOT NULL DEFAULT false,
    "approvedAt" TIMESTAMP(3),
    "approvedDocumentVersion" INTEGER,
    "riskDeclarationText" TEXT,
    "clientAuthorizationText" TEXT,
    "filingType" TEXT,
    "financialYear" TEXT,
    "itrType" TEXT,
    "clientCategory" TEXT,
    "jurisdictionCity" TEXT,
    "modeOfAcceptance" TEXT,
    "place" TEXT,
    "engagementStartDate" TIMESTAMP(3),
    "engagementStartMonth" TEXT,
    "engagementStartYear" TEXT,
    "fyEndYear" TEXT,
    "contactPersonName" TEXT,
    "businessName" TEXT,
    "constitutionOfBusiness" TEXT,
    "scopeOfEngagement" TEXT,
    "scopeExclusions" TEXT,
    "feesAndExpenses" TEXT,
    "acceptanceDate" TIMESTAMP(3),
    "outOfPocketExpenses" TEXT,
    "paymentTerms" TEXT,
    "agreementTemplateId" TEXT,
    "templateVersion" INTEGER NOT NULL DEFAULT 1,
    "placeholderValues" JSONB,
    "templatePlaceholders" JSONB,
    "renderedEngagementLetter" TEXT,
    "engagementLetterText" TEXT,
    "importantDeclarationsText" TEXT,
    "consentClausesText" TEXT,
    "approvalCertificateData" JSONB,
    "publicVerificationCode" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ItrEngagement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmailOtpLog" (
    "id" TEXT NOT NULL,
    "engagementId" TEXT NOT NULL,
    "approvalTokenId" TEXT,
    "clientEmail" TEXT NOT NULL,
    "otpHash" TEXT NOT NULL,
    "status" "EmailOtpLogStatus" NOT NULL DEFAULT 'CREATED',
    "sentAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EmailOtpLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItrFilingSummary" (
    "id" TEXT NOT NULL,
    "engagementId" TEXT NOT NULL,
    "documentVersion" INTEGER NOT NULL DEFAULT 1,
    "regime" TEXT,
    "grossTotalIncome" DECIMAL(18,2),
    "totalDeductions" DECIMAL(18,2),
    "taxableIncome" DECIMAL(18,2),
    "taxPayable" DECIMAL(18,2),
    "taxesPaid" DECIMAL(18,2),
    "refundDue" DECIMAL(18,2),
    "balancePayable" DECIMAL(18,2),
    "notes" TEXT,
    "extended" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ItrFilingSummary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApprovalToken" (
    "id" TEXT NOT NULL,
    "engagementId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "inviteCipherText" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApprovalToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OtpLog" (
    "id" TEXT NOT NULL,
    "approvalTokenId" TEXT NOT NULL,
    "status" "OtpLogStatus" NOT NULL DEFAULT 'CREATED',
    "documentVersion" INTEGER NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastAttemptAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OtpLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "details" JSONB,
    "userId" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MandatoryDeclarationAcceptance" (
    "id" TEXT NOT NULL,
    "engagementId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "declarationKey" TEXT NOT NULL,
    "declarationText" TEXT NOT NULL,
    "accepted" BOOLEAN NOT NULL DEFAULT false,
    "acceptedAt" TIMESTAMP(3),
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MandatoryDeclarationAcceptance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AgreementTemplate_templateType_isActive_idx" ON "AgreementTemplate"("templateType", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "User_authUserId_key" ON "User"("authUserId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Client_clientCode_key" ON "Client"("clientCode");

-- CreateIndex
CREATE UNIQUE INDEX "Client_pan_key" ON "Client"("pan");

-- CreateIndex
CREATE INDEX "Client_email_idx" ON "Client"("email");

-- CreateIndex
CREATE INDEX "Client_clientCode_idx" ON "Client"("clientCode");

-- CreateIndex
CREATE UNIQUE INDEX "ItrEngagement_engagementCode_key" ON "ItrEngagement"("engagementCode");

-- CreateIndex
CREATE UNIQUE INDEX "ItrEngagement_supersededById_key" ON "ItrEngagement"("supersededById");

-- CreateIndex
CREATE UNIQUE INDEX "ItrEngagement_publicVerificationCode_key" ON "ItrEngagement"("publicVerificationCode");

-- CreateIndex
CREATE INDEX "ItrEngagement_clientId_idx" ON "ItrEngagement"("clientId");

-- CreateIndex
CREATE INDEX "ItrEngagement_status_idx" ON "ItrEngagement"("status");

-- CreateIndex
CREATE INDEX "ItrEngagement_supersedesId_idx" ON "ItrEngagement"("supersedesId");

-- CreateIndex
CREATE INDEX "EmailOtpLog_engagementId_idx" ON "EmailOtpLog"("engagementId");

-- CreateIndex
CREATE INDEX "EmailOtpLog_engagementId_status_idx" ON "EmailOtpLog"("engagementId", "status");

-- CreateIndex
CREATE INDEX "EmailOtpLog_clientEmail_idx" ON "EmailOtpLog"("clientEmail");

-- CreateIndex
CREATE UNIQUE INDEX "ItrFilingSummary_engagementId_key" ON "ItrFilingSummary"("engagementId");

-- CreateIndex
CREATE UNIQUE INDEX "ApprovalToken_tokenHash_key" ON "ApprovalToken"("tokenHash");

-- CreateIndex
CREATE INDEX "ApprovalToken_engagementId_idx" ON "ApprovalToken"("engagementId");

-- CreateIndex
CREATE INDEX "OtpLog_approvalTokenId_idx" ON "OtpLog"("approvalTokenId");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "MandatoryDeclarationAcceptance_engagementId_idx" ON "MandatoryDeclarationAcceptance"("engagementId");

-- CreateIndex
CREATE INDEX "MandatoryDeclarationAcceptance_clientId_idx" ON "MandatoryDeclarationAcceptance"("clientId");

-- CreateIndex
CREATE UNIQUE INDEX "MandatoryDeclarationAcceptance_engagementId_declarationKey_key" ON "MandatoryDeclarationAcceptance"("engagementId", "declarationKey");

-- AddForeignKey
ALTER TABLE "ItrEngagement" ADD CONSTRAINT "ItrEngagement_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItrEngagement" ADD CONSTRAINT "ItrEngagement_sentByUserId_fkey" FOREIGN KEY ("sentByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItrEngagement" ADD CONSTRAINT "ItrEngagement_supersedesId_fkey" FOREIGN KEY ("supersedesId") REFERENCES "ItrEngagement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItrEngagement" ADD CONSTRAINT "ItrEngagement_supersededById_fkey" FOREIGN KEY ("supersededById") REFERENCES "ItrEngagement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItrEngagement" ADD CONSTRAINT "ItrEngagement_revokedByUserId_fkey" FOREIGN KEY ("revokedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItrEngagement" ADD CONSTRAINT "ItrEngagement_agreementTemplateId_fkey" FOREIGN KEY ("agreementTemplateId") REFERENCES "AgreementTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItrEngagement" ADD CONSTRAINT "ItrEngagement_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmailOtpLog" ADD CONSTRAINT "EmailOtpLog_engagementId_fkey" FOREIGN KEY ("engagementId") REFERENCES "ItrEngagement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItrFilingSummary" ADD CONSTRAINT "ItrFilingSummary_engagementId_fkey" FOREIGN KEY ("engagementId") REFERENCES "ItrEngagement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalToken" ADD CONSTRAINT "ApprovalToken_engagementId_fkey" FOREIGN KEY ("engagementId") REFERENCES "ItrEngagement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OtpLog" ADD CONSTRAINT "OtpLog_approvalTokenId_fkey" FOREIGN KEY ("approvalTokenId") REFERENCES "ApprovalToken"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MandatoryDeclarationAcceptance" ADD CONSTRAINT "MandatoryDeclarationAcceptance_engagementId_fkey" FOREIGN KEY ("engagementId") REFERENCES "ItrEngagement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MandatoryDeclarationAcceptance" ADD CONSTRAINT "MandatoryDeclarationAcceptance_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

