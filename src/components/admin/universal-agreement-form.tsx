"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import {
  buildAgreementExecutionAppendixPlain,
} from "@/lib/agreement-execution-appendix";
import {
  buildDefaultPlaceholderValues,
  groupFieldsBySection,
  renderAgreement,
  stripFirmPlaceholderValues,
  validateRequiredFields,
} from "@/lib/agreement-template/engine";
import { FirmIdentityLocked } from "@/components/admin/firm-identity-locked";
import type { AgreementTemplateRecord, PlaceholderFieldConfig, PlaceholderValues } from "@/lib/agreement-template/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function FieldInput({
  field,
  value,
  disabled,
  onChange,
}: {
  field: PlaceholderFieldConfig;
  value: string;
  disabled?: boolean;
  onChange: (v: string) => void;
}) {
  const common = "border-[var(--border-soft)] bg-white text-sm";
  if (field.inputType === "textarea") {
    return (
      <Textarea
        id={field.key}
        value={value}
        disabled={disabled}
        rows={3}
        onChange={(e) => onChange(e.target.value)}
        className={common}
      />
    );
  }
  if (field.inputType === "select" && field.dropdownOptions?.length) {
    return (
      <select
        id={field.key}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "flex h-10 w-full rounded-md border px-3 py-2 text-sm text-[var(--text-charcoal)]",
          common
        )}
      >
        <option value="">Select…</option>
        {field.dropdownOptions.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    );
  }
  return (
    <Input
      id={field.key}
      type={field.inputType === "email" ? "email" : field.inputType === "tel" ? "tel" : "text"}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={common}
    />
  );
}

export function UniversalAgreementForm({
  template,
  client,
  initialValues,
  allowedKeys,
  locked = false,
  submitLabel = "Save agreement",
  executionPreview,
  onPreview,
  onSubmit,
}: {
  template: AgreementTemplateRecord;
  client: { name: string; email: string; phone: string | null; pan: string | null };
  initialValues?: PlaceholderValues | null;
  /** When set, only these placeholder keys are shown in the form. */
  allowedKeys?: Set<string>;
  locked?: boolean;
  submitLabel?: string;
  /** When set, live preview appends firm + client execution blocks (pending acceptance). */
  executionPreview?: {
    engagementCode: string;
    displayClientName: string;
    clientCode?: string;
  };
  onPreview?: (rendered: string, values: PlaceholderValues) => Promise<{ ok: boolean; error?: string }>;
  onSubmit: (values: PlaceholderValues, rendered: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const fields = useMemo(() => {
    if (!allowedKeys) return template.placeholders;
    return template.placeholders.filter((f) => allowedKeys.has(f.key));
  }, [template.placeholders, allowedKeys]);
  const [values, setValues] = useState<PlaceholderValues>(() => {
    const base =
      initialValues && Object.keys(initialValues).length > 0
        ? { ...buildDefaultPlaceholderValues(fields, client), ...stripFirmPlaceholderValues(initialValues) }
        : buildDefaultPlaceholderValues(fields, client, {
            TEMPLATE_VERSION: String(template.templateVersion),
            ASSESSMENT_YEAR: "2025-26",
          });
    return stripFirmPlaceholderValues(base);
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const rendered = useMemo(
    () =>
      renderAgreement(
        template.templateBody,
        { ...values, TEMPLATE_VERSION: String(template.templateVersion) },
        {
          engagementCode: executionPreview?.engagementCode,
          clientCode: executionPreview?.clientCode,
          signed: false,
        }
      ),
    [template.templateBody, template.templateVersion, values, executionPreview]
  );

  const previewText = useMemo(() => {
    if (!executionPreview) return rendered;
    return (
      rendered +
      buildAgreementExecutionAppendixPlain({
        engagementCode: executionPreview.engagementCode,
        displayClientName: executionPreview.displayClientName,
        electronicAcceptance: null,
      })
    );
  }, [rendered, executionPreview]);

  const sections = useMemo(() => {
    const grouped = groupFieldsBySection(fields);
    return grouped.filter((s) => s.fields.length > 0);
  }, [fields]);

  const setValue = useCallback((key: string, v: string) => {
    setValues((prev) => ({ ...prev, [key]: v }));
  }, []);

  useEffect(() => {
    if (initialValues && Object.keys(initialValues).length > 0) {
      setValues((prev) => ({ ...prev, ...stripFirmPlaceholderValues(initialValues) }));
    }
  }, [initialValues]);

  return (
    <div className="grid gap-8 xl:grid-cols-2">
      <div className="space-y-8">
        <div className="rounded-lg border border-[var(--border-soft)] bg-[var(--surface-muted)]/30 px-4 py-3 text-xs text-[var(--text-muted)]">
          <span className="font-medium text-[var(--text-charcoal)]">{template.templateName}</span>
          {" · "}
          {template.templateType.replace(/_/g, " ")} · v{template.templateVersion}
          <p className="mt-2 leading-relaxed">
            Acceptance date, engagement ID, and OTP details are recorded automatically when the client
            verifies consent — not entered here.
          </p>
        </div>

        <FirmIdentityLocked />

        {sections.map(({ section, label, fields: sectionFields }) => (
          <section key={section} className="space-y-4">
            <h3 className="font-serif text-lg font-medium text-[var(--text-charcoal)]">{label}</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {sectionFields.map((field) => (
                <div
                  key={field.key}
                  className={cn("space-y-2", field.inputType === "textarea" && "sm:col-span-2")}
                >
                  <Label htmlFor={field.key} className="text-[var(--text-charcoal)]">
                    {field.label}
                    {field.required ? <span className="text-red-600"> *</span> : null}
                  </Label>
                  <FieldInput
                    field={field}
                    value={values[field.key] ?? ""}
                    disabled={locked || pending}
                    onChange={(v) => setValue(field.key, v)}
                  />
                </div>
              ))}
            </div>
          </section>
        ))}

        {!locked ? (
          <div className="flex flex-wrap gap-3 border-t border-[var(--border-soft)] pt-6">
            {onPreview ? (
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                className="border-[var(--border-soft)]"
                onClick={() => {
                  setError(null);
                  const err = validateRequiredFields(fields, values);
                  if (err) {
                    setError(err);
                    return;
                  }
                  startTransition(async () => {
                    const res = await onPreview(rendered, values);
                    if (!res.ok) setError(res.error ?? "Preview failed");
                  });
                }}
              >
                Validate & preview
              </Button>
            ) : null}
            <Button
              type="button"
              variant="forest"
              disabled={pending}
              onClick={() => {
                setError(null);
                const err = validateRequiredFields(fields, values);
                if (err) {
                  setError(err);
                  return;
                }
                startTransition(async () => {
                  const editable = stripFirmPlaceholderValues({
                    ...values,
                    TEMPLATE_VERSION: String(template.templateVersion),
                  });
                  const res = await onSubmit(editable, rendered);
                  if (!res.ok) setError(res.error ?? "Save failed");
                });
              }}
            >
              {pending ? "Saving…" : submitLabel}
            </Button>
          </div>
        ) : null}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </div>

      <div className="xl:sticky xl:top-24 xl:self-start">
        <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-card)] shadow-sm">
          <div className="border-b border-[var(--border-soft)] bg-[var(--surface-muted)]/30 px-5 py-3.5">
            <h3 className="font-serif text-base font-medium text-[var(--text-charcoal)]">Live agreement preview</h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Firm details are fixed and cannot be edited. Other fields update live.
              {executionPreview
                ? " The execution and client acceptance blocks at the end match what the client will see before OTP (pending acceptance)."
                : null}
            </p>
          </div>
          <div className="border-b border-[var(--border-soft)] p-4">
            <FirmIdentityLocked compact />
          </div>
          <div className="max-h-[min(85vh,52rem)] overflow-y-auto p-5 sm:p-6">
            <pre className="whitespace-pre-wrap font-sans text-[0.8125rem] leading-[1.75] text-[var(--text-charcoal)]">
              {previewText}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
