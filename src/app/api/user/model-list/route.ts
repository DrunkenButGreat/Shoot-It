import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { saveDirectoryEntry, saveModelEntry } from "@/lib/model-list";
import prisma from "@/lib/prisma";

const id = z.string().min(1).max(128);
const action = z.union([
  z
    .object({ applicationId: id, kind: z.enum(["FAVORITE", "BLOCKED"]) })
    .strict(),
  z.object({ modelId: id, kind: z.enum(["FAVORITE", "BLOCKED"]) }).strict(),
  z.object({ entryId: id, kind: z.literal("BLOCKED") }).strict(),
]);

export async function POST(request: Request) {
  const ownerId = (await auth())?.user?.id;
  if (!ownerId) return new NextResponse(null, { status: 401 });
  const input = action.safeParse(await request.json().catch(() => null));
  if (!input.success) return new NextResponse(null, { status: 400 });
  const data = input.data;
  if ("entryId" in data) {
    const result = await prisma.modelListEntry.updateMany({
      where: { id: data.entryId, ownerId },
      data: { kind: data.kind },
    });
    if (!result.count) return new NextResponse(null, { status: 404 });
    return NextResponse.json({ id: data.entryId, kind: data.kind });
  }
  const entry =
    "modelId" in data
      ? await saveDirectoryEntry(ownerId, data.modelId, data.kind)
      : await saveModelEntry(ownerId, data.applicationId, data.kind);
  return entry
    ? NextResponse.json(entry)
    : new NextResponse(null, { status: 404 });
}
