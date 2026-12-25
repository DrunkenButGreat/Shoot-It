import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { castingUrl } from "@/lib/casting";

const input = z.object({
  text: z.string().trim().min(1).max(5000),
  budgetCents: z.number().int().min(0).max(100_000_000),
  publishProject: z.boolean().optional(),
});
type Context = { params: Promise<{ id: string }> };
const empty = (status: number) => new NextResponse(null, { status });

async function change(request: Request, { params }: Context, ending: boolean) {
  const ownerId = (await auth())?.user?.id;
  if (!ownerId) return empty(401);
  const { id } = await params;
  const body = ending
    ? null
    : input.safeParse(await request.json().catch(() => null));
  if (body && !body.success) return empty(400);
  const result = await prisma.$transaction(async (tx) => {
    // Serialize start, edit and end so a second click cannot overwrite the original visibility.
    const [project] = await tx.$queryRaw<
      {
        isPublic: boolean;
        shortCode: string;
        isArchived: boolean;
        isTemplate: boolean;
      }[]
    >`
      SELECT "isPublic", "shortCode", "isArchived", "isTemplate" FROM "Project"
      WHERE id = ${id} AND "ownerId" = ${ownerId} FOR UPDATE
    `;
    if (!project) return empty(404);
    if (!body) {
      const current = await tx.casting.findUnique({ where: { projectId: id } });
      if (!current) return empty(404);
      await tx.casting.delete({ where: { projectId: id } });
      if (!current.wasPublic)
        await tx.project.update({ where: { id }, data: { isPublic: false } });
      return empty(204);
    }
    const { text, budgetCents, publishProject } = body.data;
    if (
      project.isArchived ||
      project.isTemplate ||
      (!project.isPublic && !publishProject)
    )
      return empty(409);
    const casting = await tx.casting.upsert({
      where: { projectId: id },
      create: { projectId: id, wasPublic: project.isPublic, text, budgetCents },
      update: { text, budgetCents },
    });
    if (!project.isPublic)
      await tx.project.update({ where: { id }, data: { isPublic: true } });
    return {
      text,
      budgetCents,
      shortCode: project.shortCode,
      code: casting.code,
    };
  });
  if (result instanceof Response) return result;
  return NextResponse.json({
    text: result.text,
    budgetCents: result.budgetCents,
    url: await castingUrl(result.shortCode, result.code),
  });
}

export const PUT = (req: Request, ctx: Context) => change(req, ctx, false);
export const DELETE = (req: Request, ctx: Context) => change(req, ctx, true);
