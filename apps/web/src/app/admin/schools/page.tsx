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
      _count: { select: { sections: true } },
    },
  });

  const branchIds = branches.map((b) => b.id);
  const streamsByBranch =
    branchIds.length > 0
      ? await prisma.stream.findMany({
          where: { branchId: { in: branchIds } },
          orderBy: [{ sequence: "asc" }, { name: "asc" }],
        })
      : [];
  const streamsByBranchId = streamsByBranch.reduce(
    (acc, s) => {
      if (!acc[s.branchId]) acc[s.branchId] = [];
      acc[s.branchId].push({ id: s.id, name: s.name, sequence: s.sequence });
      return acc;
    },
    {} as Record<string, { id: string; name: string; sequence: number }[]>
  );

  const schools: SchoolWithStreams[] = branches.map((b) => ({
    id: b.id,
    name: b.name,
    location: b.location,
    timezone: b.timezone,
    sectionCount: b._count.sections,
    streams: streamsByBranchId[b.id] ?? [],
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
