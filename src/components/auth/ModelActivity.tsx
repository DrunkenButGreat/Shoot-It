import Link from "next/link";
import { cookies } from "next/headers";
import { getDictionary, getLocale } from "@/lib/i18n";
import prisma from "@/lib/prisma";

export async function ModelActivity({
  userId,
  email,
}: {
  userId: string;
  email: string;
}) {
  const locale = getLocale(await cookies());
  const [dict, applications, projects] = await Promise.all([
    getDictionary(locale),
    prisma.projectApplication.findMany({
      where: { userId, status: "PENDING" },
      select: {
        id: true,
        createdAt: true,
        role: true,
        project: { select: { name: true, shortCode: true, isPublic: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.project.findMany({
      where: {
        isTemplate: false,
        participants: { some: { OR: [{ userId }, { userId: null, email }] } },
      },
      select: {
        id: true,
        name: true,
        date: true,
        location: true,
        isArchived: true,
        participants: { where: { email }, select: { id: true }, take: 1 },
      },
      orderBy: [
        { date: { sort: "desc", nulls: "last" } },
        { createdAt: "desc" },
      ],
    }),
  ]);
  const labels = dict.modelProfile;
  const date = (d: Date) =>
    d.toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  return (
    <div
      id="activity"
      className="grid min-w-0 scroll-mt-24 items-start gap-5 md:grid-cols-2"
    >
      <section className="studio-panel min-w-0 p-5">
        <h2 className="text-lg font-bold">
          {labels.pending}{" "}
          <span className="ml-1 text-sm font-normal text-slate-500">
            {applications.length}
          </span>
        </h2>
        {!applications.length && (
          <p className="mt-3 text-sm text-slate-500">{labels.noPending}</p>
        )}
        <ul className="mt-2 max-h-80 divide-y overflow-auto">
          {applications.map(({ id, project, createdAt, role }) => (
            <li key={id} className="break-words py-3 text-sm">
              {project.isPublic ? (
                <Link
                  className="font-semibold text-blue-700 hover:underline"
                  href={`/p/${project.shortCode}`}
                >
                  {project.name}
                </Link>
              ) : (
                <strong>{project.name}</strong>
              )}
              <p className="mt-1 text-slate-500">
                {[role, labels.applied + " " + date(createdAt)]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section className="studio-panel min-w-0 p-5">
        <h2 className="text-lg font-bold">
          {labels.participations}{" "}
          <span className="ml-1 text-sm font-normal text-slate-500">
            {projects.length}
          </span>
        </h2>
        {!projects.length && (
          <p className="mt-3 text-sm text-slate-500">{labels.noProjects}</p>
        )}
        <ul className="mt-2 max-h-80 divide-y overflow-auto">
          {projects.map(
            ({
              id,
              name,
              date: shootDate,
              isArchived,
              location,
              participants,
            }) => (
              <li key={id} className="break-words py-3 text-sm">
                {participants.length ? (
                  <Link
                    className="font-semibold text-blue-700 hover:underline"
                    href={`/project/${id}`}
                  >
                    {name}
                  </Link>
                ) : (
                  <strong>{name}</strong>
                )}
                <p className="mt-1 text-slate-500">
                  {[
                    shootDate && date(shootDate),
                    location,
                    isArchived && dict.common.archived,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </li>
            ),
          )}
        </ul>
      </section>
    </div>
  );
}
