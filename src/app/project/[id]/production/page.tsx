import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { canAccessProject, canEditProject } from "@/lib/permissions";
import { getLocale, getDictionary } from "@/lib/i18n";
import { Production } from "@/components/projects/Production";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params,
    userId = (await auth())?.user?.id;
  if (!userId || !(await canAccessProject(userId, id))) notFound();
  const editor = await canEditProject(userId, id),
    dict = await getDictionary(getLocale(await cookies()));
  const project = await prisma.project.findUniqueOrThrow({
    where: { id },
    select: {
      name: true,
      selectionImages: {
        select: {
          id: true,
          filename: true,
          path: true,
          thumbnail: true,
          versions: {
            orderBy: { number: "asc" },
            select: {
              number: true,
              file: {
                select: {
                  id: true,
                  path: true,
                  thumbnail: true,
                  filename: true,
                },
              },
              approvals: {
                select: {
                  userId: true,
                  createdAt: true,
                  user: { select: { name: true } },
                },
              },
            },
          },
        },
        orderBy: { filename: "asc" },
      },
      resultImages: editor
        ? {
            where: { isVideo: false, version: null },
            select: { id: true, filename: true },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          }
        : false,
      moodboardLinks: {
        select: {
          group: {
            select: {
              name: true,
              images: {
                where: { isVideo: false },
                select: {
                  id: true,
                  path: true,
                  thumbnail: true,
                  filename: true,
                },
              },
            },
          },
        },
      },
      participants: { select: { id: true, name: true } },
      planItems: { where: { kind: "shot" }, orderBy: { createdAt: "asc" } },
      callsheet: {
        select: {
          locationName: true,
          callTime: true,
          scheduleItems: {
            orderBy: { time: "asc" },
            select: { time: true, activity: true, notes: true, duration: true },
          },
        },
      },
    },
  });
  const ordered = editor
    ? await prisma.proofPick.findMany({
        where: {
          included: true,
          list: { projectId: id, submittedAt: { not: null } },
        },
        distinct: ["imageId"],
        select: { imageId: true },
      })
    : [];
  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 p-4 md:p-8">
      <Link href={"/project/" + id}>← {project.name}</Link>
      <h1 className="studio-page-title">{dict.studio.production}</h1>
      <Production
        initialTime={Date.now()}
        id={id}
        name={project.name}
        editor={editor}
        ordered={ordered.map((p) => p.imageId)}
        images={project.selectionImages.map((i) => ({
          ...i,
          versions: i.versions.map((v) => ({
            ...v,
            approvals: v.approvals.map((a) => ({
              mine: a.userId === userId,
              name: a.user.name,
              at: a.createdAt.toISOString(),
            })),
          })),
        }))}
        files={project.resultImages ?? []}
        refs={project.moodboardLinks.flatMap((l) =>
          l.group.images.map((i) => ({
            ...i,
            label: l.group.name + " · " + i.filename,
          })),
        )}
        people={project.participants}
        shots={project.planItems.map(
          ({ id, title, referenceId, subjectId, done }) => ({
            id,
            title,
            referenceId,
            subjectId,
            done,
          }),
        )}
        schedule={(project.callsheet?.scheduleItems ?? []).map((s) => ({
          ...s,
          time: s.time.toISOString(),
        }))}
        call={project.callsheet?.callTime?.toISOString() ?? null}
        location={project.callsheet?.locationName ?? ""}
      />
    </main>
  );
}
