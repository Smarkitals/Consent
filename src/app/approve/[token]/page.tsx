import { loadApprovePortal } from "@/lib/approve-portal";
import { InvalidApproveLink } from "@/components/approve/invalid-approve-link";
import { ApproveFlowPage } from "@/components/approve/approve-flow-page";
import {
  RevokedEngagementNotice,
  SupersededEngagementNotice,
} from "@/components/approve/approve-engagement-blocked";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Digital consent",
};

export default async function ApprovePage({ params }: { params: { token: string } }) {
  const initial = await loadApprovePortal(params.token);

  if (initial.kind === "invalid") {
    return <InvalidApproveLink message={initial.message} />;
  }
  if (initial.kind === "revoked") {
    return <RevokedEngagementNotice message={initial.message} />;
  }
  if (initial.kind === "superseded") {
    return (
      <SupersededEngagementNotice
        message={initial.message}
        replacementEngagementCode={initial.replacementEngagementCode}
      />
    );
  }

  return <ApproveFlowPage rawToken={params.token} initial={initial} />;
}
