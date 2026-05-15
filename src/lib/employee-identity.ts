import type { StaffProfile } from "@/lib/auth/admin-session";

const SANKET_EMAILS = new Set([
  "sanket.kulshrestha@smarkitals.in",
  "sanket@smarkitals.in",
  "admin@smarkitals.in",
]);

const SIMRAN_EMAIL = "simran@smarkitals.in";

export type EmployeeIdentity = {
  employeeName: string;
  employeeDesignation: string;
  employeeEmail: string;
};

export function resolveEmployeeIdentity(staff: StaffProfile | null | undefined): EmployeeIdentity {
  const email = staff?.email?.trim().toLowerCase() ?? "";

  if (SANKET_EMAILS.has(email)) {
    return {
      employeeName: "Sanket Kulshrestha",
      employeeDesignation: "Managing Partner, Smarkitals Strategist LLP",
      employeeEmail: email,
    };
  }

  if (email === SIMRAN_EMAIL) {
    return {
      employeeName: "Simran",
      employeeDesignation: "Financial Consultant, Smarkitals Strategist LLP",
      employeeEmail: email,
    };
  }

  const fullName = staff?.fullName?.trim() || staff?.name?.trim() || "Smarkitals Advisor";
  const designation = staff?.designation?.trim() || "Smarkitals Strategist LLP";

  return {
    employeeName: fullName,
    employeeDesignation: designation,
    employeeEmail: email || "consent@smarkitals.in",
  };
}

/** Persisted on engagement when consent email is sent. */
export function resolveSentByFields(staff: StaffProfile) {
  const identity = resolveEmployeeIdentity(staff);
  return {
    sentByUserId: staff.isFallback ? null : staff.id,
    sentByEmail: identity.employeeEmail,
    sentByName: identity.employeeName,
    sentByDesignation: identity.employeeDesignation,
  };
}
