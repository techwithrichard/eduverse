import { Button } from "@eduverse/ui";

function App() {
  return (
    <div className="min-h-screen bg-background p-8 text-foreground">
      <h1 className="mb-4 text-2xl font-bold">Eduverse Admin</h1>
      <p className="mb-6 text-muted-foreground">
        Administrator dashboard — users, academic structure, reports.
      </p>
      <Button variant="outline">Dashboard</Button>
    </div>
  );
}

export default App;
