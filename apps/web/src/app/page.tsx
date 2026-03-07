import Link from "next/link";
import { Button } from "@eduverse/ui";
import { getSession } from "@/lib/auth/server";

export default async function HomePage() {
  const session = await getSession();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <h1 className="mb-4 text-3xl font-bold text-foreground">Eduverse Code</h1>
      <p className="mb-8 text-muted-foreground">
        Institutional Learning Management System — K-12 & Coding Academies
      </p>
      <div className="flex gap-3">
        {session?.user ? (
          <>
            <span className="text-sm text-muted-foreground">
              {session.user.profile?.firstName ?? session.user.email}
            </span>
            <Button asChild variant="outline">
              <Link href="/admin">Admin</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/teacher/assignments">Assignments</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/learn">My projects</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/competitions">Competitions</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/api/auth/signout">Sign out</Link>
            </Button>
          </>
        ) : (
          <Button asChild>
            <Link href="/login">Sign in</Link>
          </Button>
        )}
      </div>
    </main>
  );
}
