import { AssignmentsPageClient } from "./assignments-page-client";

export default function TeacherAssignmentsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Assignments & Grading</h1>
      <AssignmentsPageClient />
    </div>
  );
}
