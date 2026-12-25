import type { Prisma, ModelListKind } from "@prisma/client";
import { modelRoles, readModelFields } from "@/lib/model-fields";
import prisma from "@/lib/prisma";

const imageSelect = {
  id: true,
  filename: true,
  path: true,
  thumbnail: true,
  isPola: true,
} as const;
const images = {
  select: imageSelect,
  orderBy: [{ isPola: "desc" }, { createdAt: "asc" }, { id: "asc" }],
} satisfies Prisma.ApplicationImageFindManyArgs;
const contact = {
  id: true,
  name: true,
  email: true,
  image: true,
  profileType: true,
  listedAsModel: true,
  phone: true,
  bio: true,
  modelData: true,
  modelImages: {
    select: { id: true, path: true, thumbnail: true, isPrimary: true },
    orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }, { id: "asc" }],
  },
} satisfies Prisma.UserSelect;
type Contact = Prisma.UserGetPayload<{ select: typeof contact }>;
type Submission = {
  images: Prisma.ApplicationImageGetPayload<{ select: typeof imageSelect }>[];
  modelData: Prisma.JsonValue;
  portfolioUrl: string | null;
  instagramUrl: string | null;
};

function presentation(
  user: Contact | null,
  shared: boolean,
  application?: Submission | null,
) {
  // Only an explicit profile application or studio listing grants live access.
  const live = shared && user?.profileType === "MODEL" ? user : null;
  const modelData = readModelFields(
    live ? live.modelData : application?.modelData,
  );
  const photos =
    live?.modelImages.map(({ isPrimary, ...image }) => ({
      ...image,
      filename: "image.webp",
      isPola: isPrimary,
    })) ?? [];
  return {
    modelData,
    images: [...photos, ...(application?.images ?? [])],
    portfolioUrl: live
      ? modelData?.portfolioUrl || null
      : (application?.portfolioUrl ?? null),
    instagramUrl: live
      ? modelData?.instagramUrl || null
      : (application?.instagramUrl ?? null),
    phone: live?.phone ?? null,
    bio: live?.bio ?? null,
  };
}

async function isStudio(ownerId: string) {
  return !!(await prisma.user.findFirst({
    where: { id: ownerId, profileType: "STUDIO" },
    select: { id: true },
  }));
}

export async function canReadModelProfile(ownerId: string, modelId: string) {
  const grant = await prisma.user.findFirst({
    where: {
      id: modelId,
      profileType: "MODEL",
      OR: [
        {
          applications: {
            some: {
              usesModelProfile: true,
              status: { not: "WITHDRAWN" },
              project: { ownerId },
            },
          },
        },
        {
          listedBy: {
            some: { ownerId, kind: "FAVORITE", usesModelProfile: true },
          },
        },
      ],
    },
    select: { id: true },
  });
  if (grant) return true;
  return (
    !!(await prisma.user.findFirst({
      where: { id: modelId, profileType: "MODEL", listedAsModel: true },
      select: { id: true },
    })) && (await isStudio(ownerId))
  );
}

const normalized = (email?: string | null) =>
  email?.trim().toLowerCase() || null;

export async function isModelBlocked(
  ownerId: string,
  userId: string | null,
  email: string,
) {
  const address = normalized(email);
  return !!(await prisma.modelListEntry.findFirst({
    where: {
      ownerId,
      kind: "BLOCKED",
      OR: [
        ...(userId ? [{ userId }] : []),
        ...(address
          ? [
              { email: address },
              {
                user: {
                  email: { equals: address, mode: "insensitive" as const },
                },
              },
            ]
          : []),
      ],
    },
    select: { id: true },
  }));
}

export async function getCastingApplications(
  ownerId: string,
  projectId: string,
) {
  const applications = await prisma.projectApplication.findMany({
    where: { projectId, project: { ownerId } },
    include: { user: { select: contact }, images },
    orderBy: { createdAt: "desc" },
  });
  const entries = await prisma.modelListEntry.findMany({
    where: { ownerId },
    select: { id: true, kind: true, userId: true, email: true },
  });
  const byUser = new Map(
    entries.filter((e) => e.userId).map((e) => [e.userId, e]),
  );
  const byEmail = new Map(
    entries.filter((e) => e.email).map((e) => [e.email, e]),
  );
  return applications.map(({ user, ...application }) => {
    const entry = application.userId
      ? byUser.get(application.userId)
      : byEmail.get(normalized(application.email));
    const { phone, bio, ...details } = presentation(
      user,
      application.usesModelProfile && application.status !== "WITHDRAWN",
      application,
    );
    return {
      ...application,
      ...details,
      user: user
        ? {
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image,
            phone,
            bio,
          }
        : null,
      listEntry: entry ? { id: entry.id, kind: entry.kind } : null,
    };
  });
}
export type CastingApplication = Awaited<
  ReturnType<typeof getCastingApplications>
>[number];

export async function getModelList(ownerId: string) {
  return loadSavedModels(ownerId, await isStudio(ownerId));
}

async function loadSavedModels(ownerId: string, studio: boolean) {
  const entries = await prisma.modelListEntry.findMany({
    where: { ownerId },
    select: {
      id: true,
      kind: true,
      guestName: true,
      email: true,
      userId: true,
      usesModelProfile: true,
      user: { select: contact },
      application: {
        select: {
          id: true,
          images,
          modelData: true,
          portfolioUrl: true,
          instagramUrl: true,
          name: true,
          status: true,
          project: { select: { ownerId: true } },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });
  return entries.map(
    ({ user, application, usesModelProfile, guestName, ...entry }) => {
      const source =
        application?.project.ownerId === ownerId &&
        application.status !== "WITHDRAWN"
          ? application
          : null;
      const listed =
        studio && user?.listedAsModel && user.profileType === "MODEL";
      const hasContact = usesModelProfile || listed || source || !user;
      return {
        ...entry,
        name: hasContact
          ? user?.name || guestName || source?.name || null
          : null,
        email: hasContact ? (user?.email ?? entry.email) : null,
        applicationId: source?.id ?? null,
        ...presentation(
          user,
          !!(usesModelProfile || listed) && entry.kind === "FAVORITE",
          source,
        ),
      };
    },
  );
}
type SavedModel = Awaited<ReturnType<typeof getModelList>>[number];
export type ModelListItem = Omit<SavedModel, "kind"> & {
  kind: ModelListKind | "DIRECTORY";
};

export async function getModelDirectory(
  ownerId: string,
): Promise<ModelListItem[]> {
  const studio = await isStudio(ownerId);
  const [saved, applicants, shared] = await Promise.all([
    loadSavedModels(ownerId, studio),
    prisma.projectApplication.findMany({
      where: {
        project: { ownerId },
        status: { not: "WITHDRAWN" },
        role: { in: modelRoles, mode: "insensitive" },
      },
      select: {
        id: true,
        userId: true,
        user: { select: contact },
        name: true,
        email: true,
        usesModelProfile: true,
        images,
        modelData: true,
        portfolioUrl: true,
        instagramUrl: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    studio
      ? prisma.user.findMany({
          where: { listedAsModel: true, profileType: "MODEL" },
          select: contact,
          orderBy: { name: "asc" },
        })
      : [],
  ]);

  // Prefer one real applicant identity per account and one per guest email. A guest
  // supplying someone else's address must never acquire a link to that profile.
  const rows: ModelListItem[] = [...saved];
  const savedByKey = new Map(
    saved.map((entry) => [entry.userId || normalized(entry.email), entry]),
  );
  const known = new Set<string>();
  const blocked = new Set(
    saved
      .filter((entry) => entry.kind === "BLOCKED")
      .map((entry) => normalized(entry.email))
      .filter(Boolean),
  );
  for (const app of applicants) {
    const email = normalized(app.user?.email ?? app.email);
    const key = app.userId || email;
    if (!key || known.has(key) || blocked.has(email)) continue;
    known.add(key);
    // A favorite may predate this submission or be linked to a deleted project.
    // Keep its entry ID but show the most recent application for this identity.
    const entry = savedByKey.get(key);
    if (entry?.kind === "BLOCKED") continue;
    const details = {
      applicationId: app.id,
      userId: app.userId,
      name: app.user?.name || app.name,
      email,
      ...presentation(
        app.user,
        app.usesModelProfile || !!(studio && app.user?.listedAsModel),
        app,
      ),
    };
    if (!entry) rows.push({ id: app.id, kind: "DIRECTORY", ...details });
    else if (!app.userId || app.usesModelProfile || !entry.modelData)
      Object.assign(entry, details);
  }
  for (const user of shared) {
    if (
      known.has(user.id) ||
      savedByKey.has(user.id) ||
      blocked.has(normalized(user.email))
    )
      continue;
    rows.push({
      id: user.id,
      kind: "DIRECTORY",
      applicationId: null,
      userId: user.id,
      name: user.name,
      email: user.email,
      ...presentation(user, true),
    });
  }
  return rows;
}

export async function saveDirectoryEntry(
  ownerId: string,
  userId: string,
  kind: ModelListKind,
) {
  if (!(await isStudio(ownerId))) return null;
  const listed = await prisma.user.findFirst({
    where: { id: userId, profileType: "MODEL", listedAsModel: true },
    select: { id: true },
  });
  if (!listed) return null;
  return prisma.modelListEntry.upsert({
    where: { ownerId_userId: { ownerId, userId } },
    create: { ownerId, userId, kind },
    update: { kind },
    select: { id: true, kind: true },
  });
}

export async function saveModelEntry(
  ownerId: string,
  applicationId: string,
  kind: ModelListKind,
) {
  const source = await prisma.projectApplication.findFirst({
    where: {
      id: applicationId,
      project: { ownerId },
      status: { not: "WITHDRAWN" },
    },
    select: { userId: true, email: true, name: true, usesModelProfile: true },
  });
  if (!source) return null;
  const userId = source.userId;
  const email = userId ? null : normalized(source.email);
  if (!userId && !email) return null;
  const fields = {
    kind,
    applicationId,
    usesModelProfile: !!userId && source.usesModelProfile,
    guestName: userId ? null : source.name,
  };
  return prisma.modelListEntry.upsert({
    where: userId
      ? { ownerId_userId: { ownerId, userId } }
      : { ownerId_email: { ownerId, email: email! } },
    create: { ownerId, userId, email, ...fields },
    update: fields,
    select: { id: true, kind: true },
  });
}
