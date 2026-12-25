import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { canAccessProject, canEditProject } from "@/lib/permissions";

const id = z.string().min(1).max(128);
const command = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("shot"),
    id,
    referenceId: id.nullable(),
    subjectId: id.nullable(),
  }),
  z.object({
    action: z.literal("versions"),
    links: z
      .array(z.object({ fileId: id, imageId: id }))
      .min(1)
      .max(100),
  }),
  z.object({ action: z.literal("approve"), fileId: id }),
]);
export async function POST(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const projectId = (await ctx.params).id,
    userId = (await auth())?.user?.id;
  if (!userId) return new NextResponse(null, { status: 401 });
  const parsed = command.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  const c = parsed.data;
  if (
    !(await (c.action === "approve" ? canAccessProject : canEditProject)(
      userId,
      projectId,
    ))
  )
    return new NextResponse(null, { status: 403 });
  const fail = () => new NextResponse(null, { status: 404 }),
    ok = () => new NextResponse(null, { status: 204 });
  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Project" WHERE id = ${projectId} FOR UPDATE`;
      if (c.action === "approve") {
        const v = await tx.resultVersion.findFirst({
          where: {
            fileId: c.fileId,
            file: { projectId },
            image: { projectId },
          },
        });
        if (!v) return fail();
        const key = { fileId: v.fileId, userId };
        await tx.versionApproval.upsert({
          where: { fileId_userId: key },
          create: key,
          update: {},
        });
        return ok();
      }
      if (c.action === "shot") {
        if (
          c.referenceId &&
          !(await tx.moodboardImage.count({
            where: {
              id: c.referenceId,
              isVideo: false,
              group: { projectLinks: { some: { projectId } } },
            },
          }))
        )
          return fail();
        if (
          c.subjectId &&
          !(await tx.participant.count({
            where: { id: c.subjectId, projectId },
          }))
        )
          return fail();
        return (
          await tx.planItem.updateMany({
            where: { id: c.id, projectId, kind: "shot" },
            data: { referenceId: c.referenceId, subjectId: c.subjectId },
          })
        ).count
          ? ok()
          : fail();
      }
      const files = c.links.map((l) => l.fileId),
        images = [...new Set(c.links.map((l) => l.imageId))];
      if (
        (await tx.resultFile.count({
          where: {
            id: { in: files },
            projectId,
            isVideo: false,
            version: null,
          },
        })) !== files.length ||
        (await tx.selectionImage.count({
          where: { id: { in: images }, projectId },
        })) !== images.length
      )
        return fail();
      const groups = await tx.resultVersion.groupBy({
        by: ["imageId"],
        where: { imageId: { in: images } },
        _max: { number: true },
      });
      const latest = new Map(
        groups.map((g) => [g.imageId, g._max.number ?? 0]),
      );
      for (const l of c.links) {
        const number = (latest.get(l.imageId) ?? 0) + 1;
        await tx.resultVersion.create({ data: { ...l, number } });
        latest.set(l.imageId, number);
      }
      return ok();
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002")
      return new NextResponse(null, { status: 409 });
    throw error;
  }
}
