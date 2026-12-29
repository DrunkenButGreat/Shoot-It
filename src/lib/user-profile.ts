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
      publicProfileEnabled: true,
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

export function getPublicProfile(id: string) {
  return prisma.user.findUnique({
    where: { id, publicProfileEnabled: true },
    select: {
      name: true,
      brandingImage: true,
      ownedProjects: {
        where: {
          isPublic: true,
          isArchived: false,
          isTemplate: false,
          OR: [{ allowApplications: true }, { casting: { isNot: null } }],
        },
        orderBy: [{ date: "asc" }, { createdAt: "desc" }],
        select: {
          shortCode: true,
          name: true,
          location: true,
          date: true,
          description: true,
          coverHidden: true,
          brandingImage: true,
          coverPositionX: true,
          coverPositionY: true,
          casting: { select: { code: true, text: true, budgetCents: true } },
        },
      },
    },
  });
}
