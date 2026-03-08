import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { prisma } from "@eduverse/database";
import { SchoolsPageClient } from "./schools-page-client";

export type SchoolWithStreams = {
  id: string;
  name: string;
  location: string | null;
  timezone: string;
  sectionCount: number;
  streams: { id: string; name: string; sequence: number }[];
};

export default async function AdminSchoolsPage() {
  const session = await getSession();
  if (!session?.user?.institutionId) redirect("/login");
  const institutionId = session.user.institutionId;

  const branches = await prisma.branch.findMany({
    where: { institutionId },
    orderBy: { name: "asc" },
    include: {
      streams: { orderBy: [{ sequence: "asc" }, { name: "asc" }] },
      _count: { select: { sections: true } },
    },
  });

  const schools: SchoolWithStreams[] = branches.map((b) => ({
    id: b.id,
    name: b.name,
    location: b.location,
    timezone: b.timezone,
    sectionCount: b._count.sections,
    streams: b.streams.map((s) => ({ id: s.id, name: s.name, sequence: s.sequence })),
  }));

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-foreground">Schools &amp; streams</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Add and manage schools (campuses) and their streams or branches. Sections in Academic structure can be assigned to a stream.
      </p>
      <SchoolsPageClient initialSchools={schools} />
    </div>
  );
}
