import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@eduverse/ui";
import { HomeClient } from "@/components/home-client";
import { getSession } from "@/lib/auth/server";

export default async function HomePage() {
  let session = null;
  try {
    session = await getSession();
  } catch {
    // Auth/session unavailable; show public home with sign-in
  }
  if (session?.user) {
    redirect("/dashboard");
  }
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <h1 className="mb-4 text-3xl font-bold text-foreground">Eduverse Code</h1>
      <p className="mb-8 text-muted-foreground">
        Institutional Learning Management System — K-12 & Coding Academies
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <HomeClient />
        <Button asChild>
          <Link href="/login">Sign in</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/register">Request access</Link>
        </Button>
      </div>
    </main>
  );
}
