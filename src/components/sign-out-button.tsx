"use client";

import { useTransition } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { devLog } from "@/lib/dev-log";

export function SignOutButton({ className }: { className?: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={className}
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const supabase = createSupabaseBrowserClient();
          await supabase.auth.signOut();
          devLog("[admin-auth:sign-out] signed out → /admin/login");
          window.location.assign("/admin/login");
        });
      }}
    >
      {pending ? "Signing out…" : "Sign out"}
    </Button>
  );
}
