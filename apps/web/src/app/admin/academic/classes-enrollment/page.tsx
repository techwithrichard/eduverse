import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { ClassesEnrollmentClient } from "./classes-enrollment-client";

export default async function ClassesEnrollmentPage() {
  const session = await getSession();
  if (!session?.user?.institutionId) redirect("/login");
  return <ClassesEnrollmentClient />;
}
