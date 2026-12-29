import { GalleryActivityCard } from "@/components/projects/GalleryActivityCard";
import { auth } from "@/auth";
import { CastingLaunch } from "@/components/applications/CastingLaunch";
import { ProjectActions } from "@/components/projects/ProjectActions";
import { ProjectCover } from "@/components/projects/ProjectCover";
import { ProjectDetails } from "@/components/projects/ProjectDetails";
import { ProjectWorkflow } from "@/components/projects/ProjectWorkflow";
import styles from "@/components/projects/ProjectOverview.module.css";
import { castingUrl } from "@/lib/casting";
import { getDictionary, getLocale } from "@/lib/i18n";
import { imagePreviewSource } from "@/lib/image-preview";
import { canAccessProject, canEditProject } from "@/lib/permissions";
import prisma from "@/lib/prisma";
import { getPublicUrl } from "@/lib/public-url";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const { id } = await params;
  if (!(await canAccessProject(session.user.id, id))) redirect("/dashboard");
  const locale = getLocale(await cookies());
  const [dict, origin, data] = await Promise.all([
    getDictionary(locale),
    getPublicUrl(),
    prisma.project.findUnique({
      where: { id },
      include: {
        owner: { select: { name: true, email: true } },
        casting: { select: { code: true, text: true, budgetCents: true } },
        callsheet: { select: { callTime: true } },
        _count: {
          select: {
            participants: true,
            contracts: true,
            selectionImages: true,
            resultImages: true,
            planItems: { where: { kind: "shot", done: true } },
            applications: { where: { status: "PENDING" } },
            appointmentSlots: true,
          },
        },
        selectionImages: {
          take: 3,
          orderBy: [{ importedAt: "desc" }, { id: "asc" }],
          select: { path: true, thumbnail: true },
        },
        moodboardLinks: {
          take: 1,
          where: { group: { images: { some: { isVideo: false } } } },
          orderBy: { order: "asc" },
          select: {
            group: {
              select: {
                images: {
                  take: 1,
                  where: { isVideo: false },
                  orderBy: { order: "asc" },
                  select: { path: true, thumbnail: true },
                },
              },
            },
          },
        },
      },
    }),
  ]);
  if (!data) redirect("/dashboard");
  const {
    owner,
    casting,
    callsheet,
    _count,
    selectionImages,
    moodboardLinks,
    ...project
  } = data;
  const isOwner = project.ownerId === session.user.id;
  const canViewActivity = isOwner || await canEditProject(session.user.id, id);
  const inactive = project.isArchived || project.isTemplate;
  const fallback = moodboardLinks[0]?.group.images[0];
  const hero = project.coverHidden
    ? null
    : project.brandingImage || (fallback && imagePreviewSource(fallback));
  const start = callsheet?.callTime ?? project.date;
  const publicUrl = `${origin}/p/${project.shortCode}`;

  return (
    <main className={styles.overview}>
      <div className="flex items-center justify-between gap-2">
        <h1 className={styles.title}>{project.name}</h1>
        {isOwner && <ProjectActions project={project} publicUrl={publicUrl} />}
      </div>
      {project.description && (
        <p className="studio-page-subtitle [overflow-wrap:anywhere]">
          {project.description}
        </p>
      )}

      <div className={styles.top}>
        <ProjectCover
          projectId={id}
          image={hero}
          editable={isOwner}
          positionX={project.coverPositionX}
          positionY={project.coverPositionY}
          coverSize={project.coverSize}
        />
        <ProjectDetails
          date={project.date?.toLocaleDateString(locale, { timeZone: "UTC" }) || dict.common.tbd}
          location={project.location || dict.common.tbd}
          address={project.address}
          owner={owner.name || owner.email}
          isPublic={project.isPublic}
          publicUrl={publicUrl}
          activity={canViewActivity && <GalleryActivityCard key={id} projectId={id} />}
        />
      </div>

      <ProjectWorkflow
        projectId={id}
        shootStarted={
          _count.planItems > 0 || (start !== null && start <= new Date())
        }
        selectionCount={_count.selectionImages}
        previews={selectionImages.map(imagePreviewSource)}
        resultCount={_count.resultImages}
        appointmentCount={
          project.allowAppointments ? _count.appointmentSlots : undefined
        }
        participantCount={_count.participants}
        contractCount={_count.contracts}
        pendingApplications={isOwner ? _count.applications : undefined}
        casting={
          isOwner &&
          (casting || !inactive) && (
            <CastingLaunch
              projectId={id}
              isPublic={project.isPublic}
              inactive={inactive}
              initialText={casting?.text ?? null}
              initialBudgetCents={casting?.budgetCents ?? null}
              initialUrl={
                casting
                  ? await castingUrl(project.shortCode, casting.code)
                  : null
              }
            />
          )
        }
      />
    </main>
  );
}
