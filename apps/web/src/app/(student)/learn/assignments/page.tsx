import { AssignmentsListClient } from "./assignments-list-client";

export default async function StudentAssignmentsPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">My Assignments</h1>
        <p className="mt-1 text-muted-foreground">
          View assignments from your classes. Open a project, complete the work, and submit.
        </p>
      </div>
      <AssignmentsListClient />
    </div>
  );
}
