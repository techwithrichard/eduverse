import Link from "next/link";

/**
 * Register / request access — institutional: accounts are created by admins.
 */
export default function RegisterPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-8 shadow-sm text-center">
        <h1 className="mb-2 text-xl font-semibold text-foreground">Request an account</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Eduverse accounts are created by your school or institution. Contact your administrator
          or IT department to get an account. You&apos;ll need to provide your email and role
          (student, teacher, or guardian).
        </p>
        <p className="mb-4 text-sm text-muted-foreground">
          Already have an account?
        </p>
        <Link
          href="/login"
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}
