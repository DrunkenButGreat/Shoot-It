import prisma from "@/lib/prisma"
import { auth } from "@/auth"
import { WorkspaceShell } from "@/components/layout/WorkspaceShell"
import { redirect } from "next/navigation"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isAdmin: true, profileType: true } })
  return <WorkspaceShell isAdmin={!!user?.isAdmin} isModel={user?.profileType === "MODEL"}>{children}</WorkspaceShell>
}
