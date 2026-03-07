import { FamilyStudentDetailClient } from "./family-student-detail-client";

export default async function FamilyStudentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <FamilyStudentDetailClient studentId={id} />;
}
