import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { AssignmentDetailClient } from "./assignment-detail-client";

type Props = { params: Promise<{ id: string }> };

export default async function AssignmentDetailPage({ params }: Props) {
  const session = await getSession();
  if (!session?.user?.id) redirect("/login");
  const { id } = await params;

  return (
    <div className="mx-auto max-w-5xl">
      <AssignmentDetailClient assignmentId={id} />
    </div>
  );
}
