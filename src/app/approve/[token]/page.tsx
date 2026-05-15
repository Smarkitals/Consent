import { loadApprovePortal } from "@/lib/approve-portal";
import { InvalidApproveLink } from "@/components/approve/invalid-approve-link";
import { ApproveFlowPage } from "@/components/approve/approve-flow-page";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Digital consent",
};

export default async function ApprovePage({ params }: { params: { token: string } }) {
  const initial = await loadApprovePortal(params.token);

  if (initial.kind === "invalid") {
    return <InvalidApproveLink message={initial.message} />;
  }

  return <ApproveFlowPage rawToken={params.token} initial={initial} />;
}
