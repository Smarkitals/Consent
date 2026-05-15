/** Human-readable reference for emails and client communications. */
export function formatEngagementReference(engagementId: string, assessmentYear: string): string {
  const short = engagementId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase();
  const ay = assessmentYear.trim().replace(/\s+/g, "") || "NA";
  return `ITR-${ay}-${short}`;
}
