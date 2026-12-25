import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ownerId = (await auth())?.user?.id;
  if (!ownerId) return new NextResponse(null, { status: 401 });
  const { id } = await params;
  const result = await prisma.modelListEntry.deleteMany({
    where: { id, ownerId },
  });
  return new NextResponse(null, { status: result.count ? 204 : 404 });
}
