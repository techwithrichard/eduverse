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
            orderBy: [{ sequence: "asc" }, { name: "asc" }],
            include: {
              branch: true,
              enrollments: { where: { status: "ACTIVE" } },
              schedules: { include: { teacher: true, subject: true } },
            },
          },
        },
      },
    },
    orderBy: { startDate: "desc" },
    take: 3,
  });

  // Collect all teacherIds across sections to detect shared teachers
  const teacherSectionCount = new Map<string, number>();
  for (const ay of academicYears) {
    for (const gl of ay.gradeLevels) {
      for (const s of gl.sections) {
        for (const sch of s.schedules) {
          const key = sch.teacherId;
          teacherSectionCount.set(key, (teacherSectionCount.get(key) ?? 0) + 1);
        }
      }
    }
  }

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
        const teacherId = teacher?.id ?? null;
        const sharedTeacher = teacherId != null && (teacherSectionCount.get(teacherId) ?? 0) > 1;
        const formatSchedule = (sch: { subject: { code?: string; name?: string }; schedule: unknown }) => {
          const days = Array.isArray((sch.schedule as { days?: string[] })?.days)
            ? (sch.schedule as { days: string[] }).days.join("/")
            : "—";
          const time = (sch.schedule as { startTime?: string })?.startTime ?? "—";
          return `${days} ${time}`;
        };
        return {
          id: s.id,
          name: s.name,
          room: s.room,
          maxCapacity: s.maxCapacity,
          enrolled,
          teacherName: teacher
            ? [(teacher.profile as { firstName?: string })?.firstName, (teacher.profile as { lastName?: string })?.lastName].filter(Boolean).join(" ")
            : null,
          teacherId,
          staffed,
          sharedTeacher: sharedTeacher ?? false,
          schedules: s.schedules.map((sch) => ({
            subject: sch.subject?.code ?? sch.subject?.name ?? "—",
            time: formatSchedule(sch),
          })),
        };
      }),
    })),
  }));

  return <AcademicStructureClient tree={tree} />;
}
