import { auth } from "@/auth"
import { redirect } from "next/navigation"
import prisma from "@/lib/prisma"
import { getCastingApplications } from "@/lib/model-list"
import { ApplicationsContent } from "@/components/applications/ApplicationsContent"

export default async function ApplicationsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/login")
  }

  const { id } = await params

  // Check access (only owner can manage applications)
  const project = await prisma.project.findUnique({
    where: { id },
    select: { ownerId: true }
  })

  if (!project || project.ownerId !== session.user.id) {
    redirect(`/project/${id}`)
  }

  const applications = await getCastingApplications(session.user.id, id)
  return <ApplicationsContent projectId={id} applications={applications} />
}
