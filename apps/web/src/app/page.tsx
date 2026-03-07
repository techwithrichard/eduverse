import { Button } from "@eduverse/ui";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <h1 className="mb-4 text-3xl font-bold text-foreground">Eduverse Code</h1>
      <p className="mb-8 text-muted-foreground">
        Institutional Learning Management System — K-12 & Coding Academies
      </p>
      <Button>Get started</Button>
    </main>
  );
}
