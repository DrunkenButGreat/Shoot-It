import { auth } from "@/auth"
import { WorkspaceShell } from "@/components/layout/WorkspaceShell"
import prisma from "@/lib/prisma"
import { notFound, redirect } from "next/navigation"

export default async function ProjectLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const { id } = await params
  const [project, user] = await Promise.all([
    prisma.project.findUnique({ where: { id }, select: { id: true, name: true, ownerId: true } }),
    prisma.user.findUnique({ where: { id: session.user.id }, select: { isAdmin: true, profileType: true } }),
  ])
  if (!project) notFound()
  return <WorkspaceShell isAdmin={!!user?.isAdmin} isModel={user?.profileType === "MODEL"} project={{ id, name: project.name, showApplications: project.ownerId === session.user.id }}>{children}</WorkspaceShell>
}
