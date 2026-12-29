import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { z } from "zod";
import { modelFieldsSchema } from "@/lib/model-fields";
import { getOwnProfile } from "@/lib/user-profile";

const profileSchema = z.object({
  name: z.string().trim().min(1),
  phone: z.string().optional().nullable(),
  role: z.string().optional().nullable(),
  bio: z.string().optional().nullable(),
  brandingColor: z.string().optional().nullable(),
  brandingImage: z.string().optional().nullable(),
  profileType: z.enum(["STUDIO", "MODEL"]).optional(),
  modelData: modelFieldsSchema.optional(),
  listedAsModel: z.boolean().optional(),
  publicProfileEnabled: z.boolean().optional(),
});

export async function GET() {
  const id = (await auth())?.user?.id;
  if (!id) return new NextResponse(null, { status: 401 });
  const user = await getOwnProfile(id);
  if (!user) return new NextResponse(null, { status: 404 });
  return NextResponse.json(user, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function PUT(request: NextRequest) {
  const id = (await auth())?.user?.id;
  if (!id) return new NextResponse(null, { status: 401 });
  const parsed = profileSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input data", details: parsed.error.issues },
      { status: 400 },
    );
  }

  const { modelData, listedAsModel, ...profile } = parsed.data;
  const { name, phone, role } = profile;
  await prisma.$transaction([
    prisma.user.update({
      where: { id },
      data: {
        ...profile,
        listedAsModel:
          profile.profileType === "STUDIO"
            ? false
            : profile.profileType === "MODEL"
              ? listedAsModel
              : undefined,
        ...(profile.profileType === "MODEL" && modelData ? { modelData } : {}),
      },
      select: { id: true },
    }),
    prisma.participant.updateMany({
      // An email match alone can link a participant. Keep model contact updates
      // inside the authorized profile views, away from shared project rosters.
      where: { userId: id, user: { profileType: "STUDIO" } },
      data: { name, phone, role },
    }),
  ]);

  return NextResponse.json({ id });
}
