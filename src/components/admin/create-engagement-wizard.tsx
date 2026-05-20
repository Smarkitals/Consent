"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { searchClientsAction } from "@/lib/actions/client-search";
import { createEngagementAction } from "@/lib/actions/engagements";
import { UniversalAgreementForm } from "@/components/admin/universal-agreement-form";
import {
  ENGAGEMENT_TYPE_OPTIONS,
  placeholderKeysForKind,
  type EngagementKind,
} from "@/lib/engagement-types";
import type { AgreementTemplateRecord, PlaceholderValues } from "@/lib/agreement-template/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ClientOption = {
  id: string;
  clientCode: string;
  name: string;
  email: string;
  pan: string | null;
};

export function CreateEngagementWizard({
  itrTemplate,
  gstTemplate,
  preselectedClientId,
}: {
  itrTemplate: AgreementTemplateRecord;
  gstTemplate: AgreementTemplateRecord;
  preselectedClientId?: string;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<EngagementKind>("ITR");
  const [clientQuery, setClientQuery] = useState("");
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [selected, setSelected] = useState<ClientOption | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searching, startSearch] = useTransition();

  const template = kind === "GST" ? gstTemplate : itrTemplate;
  const allowedKeys = useMemo(() => placeholderKeysForKind(kind), [kind]);

  const loadClients = useCallback((query: string) => {
    startSearch(async () => {
      const res = await searchClientsAction(query);
      if (res.ok) setClients(res.clients);
    });
  }, []);

  useEffect(() => {
    loadClients("");
  }, [loadClients]);

  useEffect(() => {
    if (!preselectedClientId || selected) return;
    const found = clients.find((c) => c.id === preselectedClientId);
    if (found) {
      setSelected(found);
      return;
    }
    startSearch(async () => {
      const res = await searchClientsAction(preselectedClientId);
      if (res.ok) {
        const match = res.clients.find((c) => c.id === preselectedClientId);
        if (match) setSelected(match);
      }
    });
  }, [preselectedClientId, clients, selected]);

  useEffect(() => {
    const t = setTimeout(() => loadClients(clientQuery), 250);
    return () => clearTimeout(t);
  }, [clientQuery, loadClients]);

  const clientForForm = selected
    ? {
        name: selected.name,
        email: selected.email,
        phone: null as string | null,
        pan: selected.pan,
      }
    : null;

  if (!clientForForm) {
    return (
      <div className="space-y-8">
        <CardSection title="Engagement type">
          <EngagementTypeSelect kind={kind} onChange={setKind} />
        </CardSection>

        <CardSection title="Select client">
          <p className="mb-3 text-sm text-[var(--text-muted)]">
            Search by client name, PAN, or client ID.
          </p>
          <div className="relative max-w-xl">
            <Label htmlFor="client-search" className="sr-only">
              Search clients
            </Label>
            <Input
              id="client-search"
              value={clientQuery}
              onChange={(e) => {
                setClientQuery(e.target.value);
                setDropdownOpen(true);
              }}
              onFocus={() => setDropdownOpen(true)}
              placeholder="Type name, PAN, or SSLLP-0001…"
              className="border-[var(--border-soft)] bg-white"
            />
            {dropdownOpen && clients.length > 0 ? (
              <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-md border border-[var(--border-soft)] bg-white shadow-md">
                {clients.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className="w-full px-4 py-3 text-left text-sm hover:bg-[var(--surface-muted)]/50"
                      onClick={() => {
                        setSelected(c);
                        setClientQuery("");
                        setDropdownOpen(false);
                      }}
                    >
                      <span className="font-medium text-[var(--text-charcoal)]">{c.name}</span>
                      <span className="mt-0.5 block font-mono text-xs text-[var(--text-muted)]">
                        {c.clientCode}
                        {c.pan ? ` · ${c.pan}` : ""} · {c.email}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {dropdownOpen && !searching && clientQuery && clients.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--text-muted)]">No clients match your search.</p>
            ) : null}
          </div>
        </CardSection>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--border-soft)] bg-white/90 px-4 py-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Client</p>
          <p className="font-medium text-[var(--text-charcoal)]">{selected!.name}</p>
          <p className="font-mono text-xs text-[var(--accent-forest)]">{selected!.clientCode}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="border-[var(--border-soft)]"
          onClick={() => setSelected(null)}
        >
          Change client
        </Button>
      </div>

      <CardSection title="Engagement type">
        <EngagementTypeSelect kind={kind} onChange={setKind} />
      </CardSection>

      <UniversalAgreementForm
        key={`${selected!.id}-${kind}`}
        template={template}
        client={clientForForm}
        allowedKeys={allowedKeys}
        submitLabel="Create engagement"
        executionPreview={{
          engagementCode: "(Assigned when engagement is created)",
          displayClientName: clientForForm.name,
          clientCode: selected!.clientCode,
        }}
        onSubmit={async (values: PlaceholderValues) => {
          setError(null);
          const res = await createEngagementAction({
            clientId: selected!.id,
            templateType: template.templateType,
            placeholderValues: values,
          });
          if (!res.ok) {
            setError(res.error);
            return { ok: false, error: res.error };
          }
          router.push(`/admin/engagements/${res.id}`);
          router.refresh();
          return { ok: true };
        }}
      />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}

function CardSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-[var(--border-soft)] bg-white/90 p-6 shadow-sm">
      <h2 className="font-serif text-lg font-medium text-[var(--text-charcoal)]">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function EngagementTypeSelect({
  kind,
  onChange,
}: {
  kind: EngagementKind;
  onChange: (k: EngagementKind) => void;
}) {
  return (
    <div className="max-w-xl space-y-2">
      <Label htmlFor="engagement-type" className="text-[var(--text-charcoal)]">
        Engagement type
      </Label>
      <select
        id="engagement-type"
        value={kind}
        onChange={(e) => onChange(e.target.value as EngagementKind)}
        className={cn(
          "flex h-10 w-full rounded-md border border-[var(--border-soft)] bg-white px-3 py-2 text-sm text-[var(--text-charcoal)]"
        )}
      >
        {ENGAGEMENT_TYPE_OPTIONS.map((o) => (
          <option key={o.kind} value={o.kind}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
