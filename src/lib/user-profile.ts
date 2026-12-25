import { readModelFields } from "@/lib/model-fields";
import prisma from "@/lib/prisma";

export async function getOwnProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      phone: true,
      role: true,
      bio: true,
      brandingColor: true,
      brandingImage: true,
      profileType: true,
      listedAsModel: true,
      modelData: true,
      modelImages: {
        select: {
          id: true,
          path: true,
          thumbnail: true,
          kind: true,
          isPrimary: true,
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      },
    },
  });
  return user && { ...user, modelData: readModelFields(user.modelData) };
}

export type OwnProfile = NonNullable<Awaited<ReturnType<typeof getOwnProfile>>>;
