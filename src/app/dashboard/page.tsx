import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { DashboardContent } from "@/components/projects/DashboardContent"
import prisma from "@/lib/prisma"
import { getStorageOverview } from "@/lib/storage"

export default async function DashboardPage() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/login")
  }
  const currentUserId = session.user.id

  const user = await prisma.user.findUnique({ where: { id: currentUserId }, select: { profileType: true } })
  const projects = await prisma.project.findMany({
    where: {
      OR: [
        { ownerId: session.user.id },
        {
          access: {
            some: { userId: session.user.id },
          },
        },
        {
          participants: {
            some: { email: session.user.email },
          },
        },
      ],
    },
    include: {
      _count: { select: { participants: true, selectionImages: true, resultImages: true } },
      moodboardLinks: {
        take: 1,
        orderBy: { order: "asc" },
        include: { group: { include: { images: { take: 1, orderBy: { order: "asc" } } } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  const ownProjects = projects.filter(project => project.ownerId === currentUserId)
  const sharedProjects = projects.filter(project => project.ownerId !== currentUserId)
  const [storageOverview, sharedStorage] = await Promise.all([
    getStorageOverview(ownProjects.map(project => project.id)),
    sharedProjects.length ? getStorageOverview(sharedProjects.map(project => project.id)) : Promise.resolve({ projects: [] }),
  ])
  const storageById = new Map([...storageOverview.projects, ...sharedStorage.projects].map(project => [project.projectId, project.bytes]))
  const storage = {
    totalBytes: storageOverview.totalBytes,
    projects: ownProjects.map(project => ({
      id: project.id,
      name: project.name,
      isArchived: project.isArchived,
      imageCount: project._count.selectionImages + project._count.resultImages,
      bytes: storageById.get(project.id) ?? 0,
    })),
  }

  return (
    <main><DashboardContent isModel={user?.profileType === "MODEL"} projects={projects.map(project => ({
      id: project.id,
      name: project.name,
      description: project.description,
      date: project.date?.toISOString() ?? null,
      location: project.location,
      shortCode: project.shortCode,
      isArchived: project.isArchived,
      canDelete: project.ownerId === currentUserId,
      isTemplate: project.isTemplate,
      coverPositionX: project.coverPositionX,
      coverPositionY: project.coverPositionY,
      previewImage: project.coverHidden ? null : project.brandingImage || project.moodboardLinks[0]?.group.images[0]?.thumbnail || project.moodboardLinks[0]?.group.images[0]?.path || null,
      participantCount: project._count.participants,
      selectionCount: project._count.selectionImages,
      resultCount: project._count.resultImages,
      storageBytes: storageById.get(project.id) ?? 0,
    }))} storage={storage} /></main>
  )
}
