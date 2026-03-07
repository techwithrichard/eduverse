import { getSession } from "@/lib/auth/server";
import { redirect } from "next/navigation";
import { prisma } from "@eduverse/database";
import { AcademicStructureClient } from "./academic-structure-client";

export default async function AdminAcademicStructurePage() {
  const session = await getSession();
  if (!session?.user?.institutionId) redirect("/login");
  const institutionId = session.user.institutionId;

  const academicYears = await prisma.academicYear.findMany({
    where: { institutionId },
    include: {
      gradeLevels: {
        orderBy: { sequence: "asc" },
        include: {
          sections: {
            include: {
              branch: true,
              enrollments: true,
              schedules: { include: { teacher: true, subject: true } },
            },
          },
        },
      },
    },
    orderBy: { startDate: "desc" },
    take: 3,
  });

  const tree = academicYears.map((ay) => ({
    id: ay.id,
    name: ay.name,
    isCurrent: ay.isCurrent,
    gradeLevels: ay.gradeLevels.map((gl) => ({
      id: gl.id,
      name: gl.name,
      sequence: gl.sequence,
      sections: gl.sections.map((s) => {
        const teacher = s.schedules[0]?.teacher;
        const enrolled = s.enrollments.length;
        const staffed = s.schedules.some((sch) => sch.teacherId);
        return {
          id: s.id,
          name: s.name,
          room: s.room,
          maxCapacity: s.maxCapacity,
          enrolled,
          teacherName: teacher
            ? [(teacher.profile as { firstName?: string })?.firstName, (teacher.profile as { lastName?: string })?.lastName].filter(Boolean).join(" ")
            : null,
          staffed,
          schedules: s.schedules.map((sch) => ({
            subject: sch.subject?.code ?? sch.subject?.name,
            time: "Mon/Wed 10:00 AM",
          })),
        };
      }),
    })),
  }));

  return <AcademicStructureClient tree={tree} />;
}
