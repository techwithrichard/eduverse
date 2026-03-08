import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";

export default async function AdminCompliancePage() {
  const session = await getSession();
  if (!session?.user?.institutionId || !session.user.roleNames?.includes("School Admin")) {
    redirect("/login");
  }
  redirect("/admin/settings?tab=compliance");
}
