import type { LucideIcon } from "lucide-react";
import {
  PiggyBank,
  FileSpreadsheet,
  TrendingUp,
  Shield,
  Building2,
  PenLine,
  FolderOpen,
  Scale,
} from "lucide-react";

export type FirmServiceItem = {
  Icon: LucideIcon;
  title: string;
  description: string;
};

export const FIRM_SERVICES: FirmServiceItem[] = [
  {
    Icon: PiggyBank,
    title: "Financial Planning",
    description:
      "From monthly budgeting and emergency planning to retirement and future goals, we help you create a practical financial roadmap suited to your lifestyle and income.",
  },
  {
    Icon: FileSpreadsheet,
    title: "Tax Planning & Income Tax Support",
    description:
      "Get assistance with income tax filing, tax planning, deductions, notices, capital gains, and financial documentation without unnecessary stress.",
  },
  {
    Icon: TrendingUp,
    title: "Investment Guidance",
    description:
      "Understand investment options, risk management, diversification, and long-term wealth creation strategies based on your personal financial goals.",
  },
  {
    Icon: Shield,
    title: "Insurance Planning",
    description:
      "We help you evaluate health and life insurance planning so that unexpected situations do not become financial burdens for you or your loved ones.",
  },
  {
    Icon: Building2,
    title: "Business Setup Advisory",
    description:
      "Whether you are a salaried employee, freelancer, creator, or aspiring entrepreneur, we help you understand registrations, taxation, compliance, and the right structure to begin professionally.",
  },
  {
    Icon: PenLine,
    title: "Freelancer & Creator Finance Support",
    description:
      "Support for invoicing, GST applicability, taxation, expense management, payment structuring, and financial organization for freelancers, consultants, and creators.",
  },
  {
    Icon: FolderOpen,
    title: "Loan & Financial Documentation Assistance",
    description:
      "Proper financial records can make a major difference during loans, visas, financial verification, and future financial planning. We help you stay prepared and organized.",
  },
  {
    Icon: Scale,
    title: "Legal & Compliance Support",
    description:
      "Assistance with business agreements, notices, documentation, regulatory coordination, compliance support, and legal process guidance through structured professional support.",
  },
];
