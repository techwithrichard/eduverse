"use client";

/**
 * Add User stepper: Basic Info → Role Assignment → [Parent/Guardian if Student] → Class Assignment → Review & Submit.
 * When Student is selected, at least one parent/guardian with valid email is required.
 */
import { useState, useMemo } from "react";
import { Button } from "@eduverse/ui";
import type { Role } from "@eduverse/database";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function isValidEmail(s: string): boolean {
  return EMAIL_REGEX.test(s.trim());
}

export function AddUserStepper({
  roles,
  sections,
  onClose,
  onSuccess,
  onUserCreated,
  initialRoleNames,
}: {
  roles: Role[];
  sections: { id: string; name: string; gradeLevel: { name: string } }[];
  onClose: () => void;
  onSuccess: () => void;
  /** Called after a user is created (so list can refresh); optional */
  onUserCreated?: () => void;
  /** e.g. ["Teacher"] to pre-select Teacher when opened from dashboard Add Teacher */
  initialRoleNames?: string[];
}) {
  const [step, setStep] = useState(0);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const initialRoleIds = useMemo(
    () =>
      initialRoleNames?.length && roles.length
        ? roles.filter((r) => initialRoleNames.includes(r.name)).map((r) => r.id)
        : [],
    [initialRoleNames, roles]
  );
  const [roleIds, setRoleIds] = useState<string[]>(() =>
    initialRoleIds.length > 0 ? [initialRoleIds[0]!] : []
  );
  const [sectionIds, setSectionIds] = useState<string[]>([]);
  const [assignLater, setAssignLater] = useState(false);
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successJustCreated, setSuccessJustCreated] = useState(false);

  // Parent/Guardian (when Student role selected)
  const [fatherFullName, setFatherFullName] = useState("");
  const [fatherEmail, setFatherEmail] = useState("");
  const [fatherPhone, setFatherPhone] = useState("");
  const [motherFullName, setMotherFullName] = useState("");
  const [motherEmail, setMotherEmail] = useState("");
  const [motherPhone, setMotherPhone] = useState("");
  const [notificationRecipient, setNotificationRecipient] = useState<"father" | "mother" | "both">("both");

  const isStudent = roleIds.some((id) => roles.find((r) => r.id === id)?.name === "Student");
  const isTeacher = roleIds.some((id) => roles.find((r) => r.id === id)?.name === "Teacher");

  const STEPS = useMemo(
    () => ["Basic Info", "Role Assignment", ...(isStudent ? ["Parent/Guardian"] : []), "Class Assignment", "Review & Submit"],
    [isStudent]
  );

  const hasFatherEmail = fatherEmail.trim() && isValidEmail(fatherEmail);
  const hasMotherEmail = motherEmail.trim() && isValidEmail(motherEmail);
  const atLeastOneGuardian = hasFatherEmail || hasMotherEmail;
  const guardianValidationError =
    isStudent &&
    !atLeastOneGuardian &&
    (fatherEmail.trim() || motherEmail.trim())
      ? "Enter a valid email for at least one parent/guardian."
      : isStudent && !atLeastOneGuardian
        ? "At least one parent/guardian with a valid email is required for students."
        : hasFatherEmail && !fatherFullName.trim()
          ? "Father full name is required when email is provided."
          : hasMotherEmail && !motherFullName.trim()
            ? "Mother full name is required when email is provided."
            : null;

  const next = () => {
    setError("");
    if (step === 0 && (!firstName.trim() || !lastName.trim() || !email.trim())) {
      setError("First name, last name, and email are required.");
      return;
    }
    if (step === 1 && roleIds.length === 0) {
      setError("Select one role.");
      return;
    }
    const parentStepIndex = STEPS.indexOf("Parent/Guardian");
    if (parentStepIndex >= 0 && step === parentStepIndex && guardianValidationError) {
      setError(guardianValidationError);
      return;
    }
    if (step < STEPS.length - 1) setStep((s) => s + 1);
    else submit();
  };

  const submit = async () => {
    if (isStudent && guardianValidationError) {
      setError(guardianValidationError);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const guardians: { type: "father" | "mother"; fullName: string; email: string; phone?: string }[] = [];
      if (fatherFullName.trim() || fatherEmail.trim()) {
        guardians.push({
          type: "father",
          fullName: fatherFullName.trim(),
          email: fatherEmail.trim(),
          phone: fatherPhone.trim() || undefined,
        });
      }
      if (motherFullName.trim() || motherEmail.trim()) {
        guardians.push({
          type: "mother",
          fullName: motherFullName.trim(),
          email: motherEmail.trim(),
          phone: motherPhone.trim() || undefined,
        });
      }

      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          profile: {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            phone: phone.trim() || undefined,
            dateOfBirth: dateOfBirth.trim() || undefined,
          },
          roleIds,
          sectionIds: assignLater ? [] : sectionIds,
          sendWelcomeEmail,
          ...(isStudent && guardians.length > 0 && {
            guardians: guardians.filter((g) => g.email && isValidEmail(g.email)),
            notificationRecipient,
          }),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create user");
      onUserCreated?.();
      setSuccessJustCreated(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create user");
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndAddAnother = () => {
    setStep(0);
    setFirstName("");
    setLastName("");
    setEmail("");
    setPhone("");
    setDateOfBirth("");
    setRoleIds(initialRoleIds.length > 0 ? [initialRoleIds[0]!] : []);
    setSectionIds([]);
    setAssignLater(false);
    setSendWelcomeEmail(true);
    setError("");
    setFatherFullName("");
    setFatherEmail("");
    setFatherPhone("");
    setMotherFullName("");
    setMotherEmail("");
    setMotherPhone("");
    setNotificationRecipient("both");
    setSuccessJustCreated(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-lg border border-border bg-card p-6 shadow-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Add User</h2>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
            ×
          </button>
        </div>

        {successJustCreated ? (
          <div className="space-y-4 py-4">
            <p className="rounded-md bg-green-100 px-3 py-2 text-sm font-medium text-green-800 dark:bg-green-900/30 dark:text-green-200">
              User created successfully.
            </p>
            <p className="text-sm text-muted-foreground">Would you like to add another user?</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={resetAndAddAnother} variant="outline">
                Add another user
              </Button>
              <Button onClick={onSuccess}>
                Close
              </Button>
            </div>
          </div>
        ) : (
          <>
        <div className="mb-4 flex flex-wrap gap-2">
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
            <p className="text-sm font-medium text-foreground">Student information</p>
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
              <label className="block text-sm font-medium text-foreground">Date of birth</label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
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
            <p className="text-sm text-muted-foreground">Select one role.</p>
            {roles.map((r) => (
              <label key={r.id} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="user-role"
                  checked={roleIds.includes(r.id)}
                  onChange={() => setRoleIds([r.id])}
                />
                <span className="text-sm text-foreground">{r.name}</span>
              </label>
            ))}
            {isTeacher && (
              <p className="text-xs text-muted-foreground">Teacher selected — Subject expertise can be set later.</p>
            )}
            {isStudent && (
              <p className="text-xs text-amber-600 dark:text-amber-400">Student selected — You will add at least one parent/guardian in the next step.</p>
            )}
          </div>
        )}

        {STEPS[step] === "Parent/Guardian" && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">At least one parent/guardian with a valid email is required. Leave fields blank if not applicable.</p>

            <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-3">
              <p className="text-sm font-medium text-foreground">Father</p>
              <div>
                <label className="block text-xs text-muted-foreground">Full name</label>
                <input
                  value={fatherFullName}
                  onChange={(e) => setFatherFullName(e.target.value)}
                  placeholder="e.g. John Smith"
                  className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground">Email</label>
                <input
                  type="email"
                  value={fatherEmail}
                  onChange={(e) => setFatherEmail(e.target.value)}
                  placeholder="father@example.com"
                  className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground">Phone</label>
                <input
                  value={fatherPhone}
                  onChange={(e) => setFatherPhone(e.target.value)}
                  placeholder="Optional"
                  className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-3">
              <p className="text-sm font-medium text-foreground">Mother</p>
              <div>
                <label className="block text-xs text-muted-foreground">Full name</label>
                <input
                  value={motherFullName}
                  onChange={(e) => setMotherFullName(e.target.value)}
                  placeholder="e.g. Jane Smith"
                  className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground">Email</label>
                <input
                  type="email"
                  value={motherEmail}
                  onChange={(e) => setMotherEmail(e.target.value)}
                  placeholder="mother@example.com"
                  className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground">Phone</label>
                <input
                  value={motherPhone}
                  onChange={(e) => setMotherPhone(e.target.value)}
                  placeholder="Optional"
                  className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-sm font-medium text-foreground mb-2">Default communication recipient</p>
              <p className="text-xs text-muted-foreground mb-2">Who receives school notifications?</p>
              <div className="space-y-2">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="notificationRecipient"
                    checked={notificationRecipient === "father"}
                    onChange={() => setNotificationRecipient("father")}
                  />
                  <span className="text-sm">Send notifications to father</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="notificationRecipient"
                    checked={notificationRecipient === "mother"}
                    onChange={() => setNotificationRecipient("mother")}
                  />
                  <span className="text-sm">Send notifications to mother</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="notificationRecipient"
                    checked={notificationRecipient === "both"}
                    onChange={() => setNotificationRecipient("both")}
                  />
                  <span className="text-sm">Send notifications to both</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {STEPS[step] === "Class Assignment" && (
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
                <label className="block text-sm font-medium text-foreground">Class / Section</label>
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

        {STEPS[step] === "Review & Submit" && (
          <div className="space-y-3 rounded border border-border bg-muted/30 p-3 text-sm">
            <p><strong>Name:</strong> {firstName} {lastName}</p>
            <p><strong>Email:</strong> {email}</p>
            {dateOfBirth && <p><strong>Date of birth:</strong> {dateOfBirth}</p>}
            <p><strong>Roles:</strong> {roleIds.map((id) => roles.find((r) => r.id === id)?.name).join(", ")}</p>
            {isStudent && (hasFatherEmail || hasMotherEmail) && (
              <>
                <p><strong>Parent/Guardian:</strong></p>
                {hasFatherEmail && <p className="ml-2">Father: {fatherFullName || "—"} ({fatherEmail})</p>}
                {hasMotherEmail && <p className="ml-2">Mother: {motherFullName || "—"} ({motherEmail})</p>}
                <p><strong>Notifications:</strong> {notificationRecipient}</p>
              </>
            )}
            <p><strong>Sections:</strong> {assignLater ? "Assign later" : sectionIds.length ? sectionIds.length + " selected" : "None"}</p>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={sendWelcomeEmail}
                onChange={(e) => setSendWelcomeEmail(e.target.checked)}
              />
              <span>Send welcome email</span>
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
          </>
        )}
      </div>
    </div>
  );
}
