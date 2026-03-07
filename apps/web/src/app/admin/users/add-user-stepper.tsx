"use client";

/**
 * Add User stepper: Basic Info → Role Assignment → Class Assignment (optional) → Review & Submit (requirements 6.3).
 * Send welcome email toggle (default: true).
 */
import { useState } from "react";
import { Button } from "@eduverse/ui";
import type { Role } from "@eduverse/database";

const STEPS = ["Basic Info", "Role Assignment", "Class Assignment", "Review & Submit"];

export function AddUserStepper({
  roles,
  sections,
  onClose,
  onSuccess,
}: {
  roles: Role[];
  sections: { id: string; name: string; gradeLevel: { name: string } }[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [step, setStep] = useState(0);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const [sectionIds, setSectionIds] = useState<string[]>([]);
  const [assignLater, setAssignLater] = useState(false);
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isTeacher = roleIds.some(
    (id) => roles.find((r) => r.id === id)?.name === "Teacher"
  );

  const next = () => {
    setError("");
    if (step === 0 && (!firstName.trim() || !lastName.trim() || !email.trim())) {
      setError("First name, last name, and email are required.");
      return;
    }
    if (step === 1 && roleIds.length === 0) {
      setError("Select at least one role.");
      return;
    }
    if (step < STEPS.length - 1) setStep((s) => s + 1);
    else submit();
  };

  const submit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          profile: { firstName: firstName.trim(), lastName: lastName.trim(), phone: phone.trim() || undefined },
          roleIds,
          sectionIds: assignLater ? [] : sectionIds,
          sendWelcomeEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create user");
      onSuccess();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create user");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-lg border border-border bg-card p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Add User</h2>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
            ×
          </button>
        </div>
        <div className="mb-4 flex gap-2">
          {STEPS.map((label, i) => (
            <span
              key={label}
              className={`rounded px-2 py-1 text-xs ${
                i === step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {i + 1}. {label}
            </span>
          ))}
        </div>

        {step === 0 && (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-foreground">First Name *</label>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Last Name *</label>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Email *</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              />
              <p className="mt-1 text-xs text-muted-foreground">Username will be auto-generated from email.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Select one or more roles. Permission preview is read-only.</p>
            {roles.map((r) => (
              <label key={r.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={roleIds.includes(r.id)}
                  onChange={(e) =>
                    setRoleIds((prev) =>
                      e.target.checked ? [...prev, r.id] : prev.filter((id) => id !== r.id)
                    )
                  }
                />
                <span className="text-sm text-foreground">{r.name}</span>
              </label>
            ))}
            {isTeacher && (
              <p className="text-xs text-muted-foreground">Teacher selected — Subject expertise can be set later.</p>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={assignLater}
                onChange={(e) => setAssignLater(e.target.checked)}
              />
              <span className="text-sm text-foreground">Assign later</span>
            </label>
            {!assignLater && (
              <div>
                <label className="block text-sm font-medium text-foreground">Sections (optional)</label>
                <div className="mt-1 max-h-40 space-y-1 overflow-y-auto rounded border border-input p-2">
                  {sections.map((s) => (
                    <label key={s.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={sectionIds.includes(s.id)}
                        onChange={(e) =>
                          setSectionIds((prev) =>
                            e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)
                          )
                        }
                      />
                      <span className="text-sm">{s.name} ({s.gradeLevel.name})</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3 rounded border border-border bg-muted/30 p-3 text-sm">
            <p><strong>Name:</strong> {firstName} {lastName}</p>
            <p><strong>Email:</strong> {email}</p>
            <p><strong>Roles:</strong> {roleIds.map((id) => roles.find((r) => r.id === id)?.name).join(", ")}</p>
            <p><strong>Sections:</strong> {assignLater ? "Assign later" : sectionIds.length ? sectionIds.length + " selected" : "None"}</p>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={sendWelcomeEmail}
                onChange={(e) => setSendWelcomeEmail(e.target.checked)}
              />
              <span>Send welcome email (default: true)</span>
            </label>
          </div>
        )}

        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          {step > 0 && (
            <Button variant="outline" onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          )}
          <Button onClick={next} disabled={submitting}>
            {step < STEPS.length - 1 ? "Next" : "Submit"}
          </Button>
        </div>
      </div>
    </div>
  );
}
