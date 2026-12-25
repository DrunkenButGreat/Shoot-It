import { getPublicUrl } from "@/lib/public-url"
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { appConfig } from '@/config/app.config'
import prisma from '@/lib/prisma'
import { verifyRecaptcha } from '@/lib/recaptcha'
import { sendMail } from '@/lib/mail'
import { randomUUID } from 'node:crypto'
import { rm } from 'node:fs/promises'
import { z } from 'zod'
import { canAccessProject } from '@/lib/permissions'
import { hasRequiredMeasurements, isModelRole, modelFieldsSchema, readModelFields } from '@/lib/model-fields'
import { isModelBlocked, getCastingApplications } from '@/lib/model-list'
import { ApplicationImageError, applicationUploads, storeApplicationImages } from '@/lib/application-images'
import path from 'path'

// GET /api/projects/[id]/applications - List applications for the project owner
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: projectId } = await params

    // Check if user is the project owner
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { ownerId: true }
    })

    if (!project || project.ownerId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const applications = await getCastingApplications(session.user.id, projectId)

    return NextResponse.json(applications)
  } catch (error) {
    console.error('Error fetching applications:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

const applicationForm = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(320),
  role: z.string().trim().min(1).max(100),
  message: z.string().trim().max(5000).optional(),
  portfolioUrl: z.string().trim().max(2048).optional(),
  instagramUrl: z.string().trim().max(2048).optional(),
})

function applicationError(error: string, status = 400) {
  return NextResponse.json({ error }, { status })
}

function htmlText(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

// POST /api/projects/[id]/applications - Submit a new application
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params
    const session = await auth()
    const userId = session?.user?.id || null
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: {
        id: true, name: true, isPublic: true, allowApplications: true, ownerId: true,
        casting: { select: { code: true } }, isArchived: true, isTemplate: true,
        owner: { select: { email: true } },
      }
    })
    if (!project) return applicationError('closed', 404)

    if (userId && request.headers.get('sec-fetch-site') === 'cross-site') return applicationError('invalidData', 403)
    if (Number(request.headers.get('content-length')) >= appConfig.limits.maxUploadSize) return applicationError('totalSize', 413)
    const form = await request.formData().catch(() => null)
    if (!form) return applicationError('invalidData')
    // A casting link only opens applications on a public project. Revoked links never fall back.
    const codes = form.getAll('castingCode')
    if (codes.length) {
      if (!project.isPublic || project.isArchived || project.isTemplate ||
          codes.length !== 1 || !project.casting?.code || codes[0] !== project.casting.code) {
        return applicationError('closed', 404)
      }
    } else {
      if (!project.isPublic && (!userId || !await canAccessProject(userId, projectId))) return applicationError('closed', 404)
      if (!project.allowApplications) return applicationError('closed')
    }

    const token = form.get('recaptchaToken')
    if (!userId && !token) return applicationError('captcha')
    if (token && (typeof token !== 'string' || !await verifyRecaptcha(token))) return applicationError('captcha', 403)

    // The form cannot substitute another account or email address.
    const account = userId ? await prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true, email: true, profileType: true, modelData: true,
        modelImages: { where: { kind: 'POLA', isPrimary: true }, select: { id: true }, take: 1 },
      },
    }) : null
    if (userId && !account) return applicationError('profileChanged', 401)
    const { name, email, role, message, portfolioUrl, instagramUrl } = applicationForm.parse({
      ...Object.fromEntries(form),
      name: account?.name || form.get('name'),
      email: account?.email || form.get('email'),
    })
    const isModel = isModelRole(role)
    const usesModelProfile = isModel && account?.profileType === 'MODEL'
    if (usesModelProfile !== (form.get('usesModelProfile') === 'true')) return applicationError('profileChanged')
    if (usesModelProfile && !account?.modelImages.length) return applicationError('profilePolaRequired')
    if (!usesModelProfile && portfolioUrl && (!/^https?:\/\//i.test(portfolioUrl) || !URL.canParse(portfolioUrl))) {
      return applicationError('invalidWebsite')
    }
    const modelData = isModel && !usesModelProfile ? modelFieldsSchema.parse(JSON.parse(String(form.get('modelData') ?? '{}'))) : undefined
    if (isModel && !hasRequiredMeasurements(usesModelProfile ? readModelFields(account?.modelData) : modelData)) {
      return applicationError(usesModelProfile ? 'profileMeasurementsRequired' : 'measurementsRequired')
    }
    if (modelData) {
      delete modelData.portfolioUrl
      delete modelData.instagramUrl
    }
    const uploads = applicationUploads(form, isModel, usesModelProfile)
    // Keep blocklist membership private. No notification or attachment is created for blocked contacts.
    const success = () => NextResponse.json({ success: true }, { status: 201 })
    if (await isModelBlocked(project.ownerId, userId, email)) return success()

    const id = randomUUID()
    const directory = path.join(process.cwd(), 'uploads', 'applications', project.id, id)
    try {
      const images = await storeApplicationImages(uploads, directory, `/api/uploads/applications/${project.id}/${id}`, isModel)
      await prisma.projectApplication.create({
        data: {
          id, projectId, userId, name: account?.name ? null : name, email: account ? null : email.toLowerCase(),
          role: isModel ? 'Model' : role, message, modelData, usesModelProfile,
          portfolioUrl: usesModelProfile ? null : portfolioUrl,
          instagramUrl: usesModelProfile ? null : instagramUrl,
          images: { create: images },
        },
      })
    } catch (error) {
      if (uploads.length) await rm(directory, { recursive: true, force: true })
      throw error
    }

    await sendMail({
      to: project.owner.email,
      subject: `Neue Bewerbung für ${project.name}`,
      text: `Es ist eine neue Bewerbung für dein Projekt "${project.name}" eingegangen von ${name}.`,
      html: `
        <h1>Neue Bewerbung</h1>
        <p>Es ist eine neue Bewerbung für dein Projekt <strong>${htmlText(project.name)}</strong> eingegangen.</p>
        <p><strong>Bewerber:</strong> ${htmlText(name)}</p>
        <p><strong>Nachricht:</strong><br/>${htmlText(message || 'Keine Nachricht hinterlassen.')}</p>
        <p><a href="${await getPublicUrl()}/project/${projectId}/applications">Bewerbung ansehen</a></p>
      `
    })
    await sendMail({
      to: email,
      subject: `Bewerbung eingegangen: ${project.name}`,
      text: `Deine Bewerbung für das Projekt "${project.name}" wurde erfolgreich übermittelt.`,
      html: `
        <h1>Bewerbung bestätigt</h1>
        <p>Deine Bewerbung für das Projekt <strong>${htmlText(project.name)}</strong> wurde erfolgreich übermittelt.</p>
        <p>Der Projektbesitzer wird deine Bewerbung prüfen.</p>
      `
    })
    return success()
  } catch (error) {
    if (error instanceof ApplicationImageError) return applicationError(error.message)
    if (error instanceof z.ZodError || error instanceof SyntaxError) return applicationError('invalidData')
    console.error('Error submitting application:', error)
    return applicationError('submitError', 500)
  }
}
