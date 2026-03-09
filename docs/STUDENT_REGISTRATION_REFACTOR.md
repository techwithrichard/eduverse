# Student Registration Refactor: Parent/Guardian at Creation

## 1. Proposed database schema updates

### GuardianStudent

- **New column**: `receivesNotifications Boolean @default(true)`
  - Indicates whether school communications are sent to this guardian for this student.
  - Used to implement “Send notifications to father / mother / both”.

No new tables. Parents/guardians remain **User** records; links remain **GuardianStudent** (guardianId → User, studentId → User). Parent records are created as Users (no role) and linked via GuardianStudent when a student is created with guardian data.

### Migration

- `packages/database/prisma/migrations/20250308100000_guardian_receives_notifications/migration.sql`  
  - Adds `receivesNotifications` to `guardian_students`.

---

## 2. Updated student registration form structure

The **Add User** stepper (admin) now has **dynamic steps** when the selected role is Student:

1. **Basic Info** – First name, Last name, Date of birth, Email, Phone (student).
2. **Role Assignment** – Select role(s). If Student is selected, next step is Parent/Guardian.
3. **Parent/Guardian** (only when Student is selected):
   - **Father**: Full name, Email, Phone (all optional block; at least one parent with valid email required).
   - **Mother**: Full name, Email, Phone (same).
   - **Default communication recipient**: Radio – “Send notifications to father” | “mother” | “both”.
4. **Class Assignment** – Assign later or select section(s).
5. **Review & Submit** – Summary including parent/guardian and notification preference.

Validation:

- At least one parent/guardian with a **valid email** is required when creating a student (in the new flow).
- If an email is provided for a parent, **full name** is required for that parent.
- Parent emails must be **unique** (no duplicate emails).
- Submission is blocked until these are satisfied.

---

## 3. Backend API changes

### POST /api/admin/users

- **Request body (extended)**  
  - `profile.dateOfBirth` (optional) – stored in `profile` JSON.  
  - `guardians` (optional array) – only used when creating a **Student**:
    - `{ type: "father" | "mother", fullName, email, phone? }`
    - At least one guardian with valid email required when `guardians` is provided and non-empty.
  - `notificationRecipient` (optional) – `"father" | "mother" | "both"`; required when `guardians` is provided.

- **Validation**
  - When `roleIds` includes Student **and** `guardians` is a non-empty array:
    - At least one guardian must have a valid email.
    - All guardian emails must be valid and unique.
    - Each guardian with an email must have `fullName`.
    - `notificationRecipient` must be one of `father`, `mother`, `both`.

- **Behaviour**
  - Single **transaction**:
    1. Create **student** User (with profile, roles, optional dateOfBirth).
    2. For each guardian in `guardians` with valid email:
       - If a User with that email exists in the institution → use that User.
       - Else create a new User (no role, PENDING, generated password).
    3. Create **GuardianStudent** for each (guardianId, studentId, relationship `father`/`mother`, `receivesNotifications` from `notificationRecipient`).
    4. Create enrollments (same as before) inside the same transaction.

- **Backwards compatibility**
  - If **Student** is created **without** a `guardians` array (or empty array), no guardian validation and no guardian creation. Existing callers that do not send `guardians` continue to work. Existing students without parents remain valid.

### POST /api/admin/guardian-link

- **Request body**
  - Optional: `receivesNotifications` (boolean, default `true`).
- **Behaviour**
  - Create/update **GuardianStudent** including `receivesNotifications` so linking a guardian later can still set notification preference.

---

## 4. Validation rules

| Rule | Where | Behaviour |
|------|--------|-----------|
| At least one parent/guardian with valid email (when creating student with guardians) | API + form | API returns 400 if `guardians` is non-empty and no valid guardian email. Form blocks submit and shows error. |
| Valid email format | API + form | Regex `^[^\s@]+@[^\s@]+\.[^\s@]+$`. API 400 on invalid; form validates before submit. |
| Full name required when email provided | API + form | API 400 if guardian has email but no fullName. Form shows inline error. |
| Guardian emails unique | API | 400 if duplicate emails in `guardians`. |
| notificationRecipient when guardians sent | API | Required and must be `father` \| `mother` \| `both` when `guardians` is non-empty. |
| Student can be created without guardians | API | Allowed when `guardians` is omitted or empty (backwards compatibility). |

---

## 5. Example implementation code

### API: guardian creation inside transaction (excerpt)

```ts
// In POST /api/admin/users, inside prisma.$transaction:
for (const g of guardians) {
  if (!g.email?.trim() || !isValidEmail(g.email)) continue;
  const email = g.email.trim().toLowerCase();
  let guardianUser = await tx.user.findUnique({
    where: { institutionId_email: { institutionId, email } },
  });
  if (!guardianUser) {
    guardianUser = await tx.user.create({
      data: {
        institutionId,
        email,
        profile: { firstName, lastName, username: email.split("@")[0], phone: g.phone?.trim() },
        password: await bcrypt.hash(randomPassword, 10),
        status: "PENDING",
      },
    });
  }
  const receivesNotifications =
    notificationRecipient === "both" ||
    (notificationRecipient === "father" && g.type === "father") ||
    (notificationRecipient === "mother" && g.type === "mother");
  await tx.guardianStudent.create({
    data: {
      guardianId: guardianUser.id,
      studentId: user.id,
      relationship: g.type === "father" ? "father" : g.type === "mother" ? "mother" : "Guardian",
      isPrimary: guardianUserIds.length === 0,
      canViewGrades: true,
      canViewPortfolio: true,
      canCommunicate: true,
      receivesNotifications,
    },
  });
}
```

### Form: building payload when Student role is selected

```ts
const guardians = [];
if (fatherFullName.trim() || fatherEmail.trim()) {
  guardians.push({ type: "father", fullName: fatherFullName.trim(), email: fatherEmail.trim(), phone: fatherPhone.trim() || undefined });
}
if (motherFullName.trim() || motherEmail.trim()) {
  guardians.push({ type: "mother", fullName: motherFullName.trim(), email: motherEmail.trim(), phone: motherPhone.trim() || undefined });
}

body: JSON.stringify({
  email,
  profile: { firstName, lastName, phone, dateOfBirth: dateOfBirth || undefined },
  roleIds,
  sectionIds: assignLater ? [] : sectionIds,
  sendWelcomeEmail,
  ...(isStudent && guardians.length > 0 && {
    guardians: guardians.filter((g) => g.email && isValidEmail(g.email)),
    notificationRecipient,
  }),
}),
```

---

## 6. Backwards compatibility summary

- **Existing students** without parents: unchanged; no data migration.
- **Existing POST /api/admin/users** callers that do not send `guardians`: still allowed; student is created without parents.
- **New admin UI**: when adding a Student, Parent/Guardian step is shown and at least one parent with valid email is required before submit; payload includes `guardians` and `notificationRecipient`.
- **Guardian linking** (e.g. Guardians page): still supported; optional `receivesNotifications` on link API.
