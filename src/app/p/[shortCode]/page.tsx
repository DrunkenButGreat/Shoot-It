import { GalleryVisit } from "@/components/public/GalleryVisit";
import type { CSSProperties, ReactNode } from "react";
import type { Prisma } from "@prisma/client";
import {
  ArrowRight, Banknote, Calendar, CalendarDays, ChevronDown, Clock,
  FileText, Image as ImageIcon, Images, Info, LogIn, MapPin, Users, type LucideIcon,
} from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { CastingBudget } from "@/components/applications/CastingBudget";
import { AppointmentPublicList, ScheduleTime } from "@/components/appointments/AppointmentPublicList";
import { BrandMark } from "@/components/layout/BrandMark";
import { ApplicationForm } from "@/components/projects/ApplicationForm";
import { PublicGallery } from "@/components/public/PublicGallery";
import { Button } from "@/components/ui/button";
import { applicationPath } from "@/lib/casting";
import { getDictionary, getLocale } from "@/lib/i18n";
import { imagePreviewSource } from "@/lib/image-preview";
import { getParticipantPortrait } from "@/lib/participant-portrait";
import { canAccessProject } from "@/lib/permissions";
import prisma from "@/lib/prisma";
import { profileInitials } from "@/lib/utils";
import styles from "./ProjectPage.module.css";

export default async function PublicProjectPage({
  params, searchParams,
}: {
  params: Promise<{ shortCode: string }>;
  searchParams: Promise<{ casting?: string | string[] }>;
}) {
  const { shortCode } = await params;
  const session = await auth();
  const locale = getLocale(await cookies());
  const dict = await getDictionary(locale);
  const t = dict.publicProject;
  const path = `/p/${shortCode}`;
  // Read the site key from the running container even when using a prebuilt image.
  const { NEXT_PUBLIC_RECAPTCHA_SITE_KEY, RECAPTCHA_SECRET_KEY } = process.env;
  const project = await prisma.project.findUnique({
    where: { shortCode },
    include: {
      casting: { select: { code: true, text: true, budgetCents: true } },
      owner: { select: { name: true, image: true, brandingColor: true, brandingImage: true } },
    },
  });
  if (!project) notFound();

  const casting = project.isPublic && !project.isArchived && !project.isTemplate ? project.casting : null;
  const requestedCasting = (await searchParams)?.casting;
  if (requestedCasting !== undefined && requestedCasting !== casting?.code) notFound();

  const userHasAccess = session?.user?.id
    ? await canAccessProject(session.user.id, project.id)
    : false;

  if (!project.isPublic && !userHasAccess) {
    if (!session?.user?.id) redirect(`/login?callbackUrl=${path}`);
    return (
      <main className="m-auto max-w-md space-y-4 p-6 text-center">
        <h1 className="text-2xl font-bold">{t.privateProject}</h1>
        <p>{t.noProjectAccess}</p>
        <Button asChild><Link href="/dashboard">{t.goToDashboard}</Link></Button>
      </main>
    );
  }

  // Fetch only released content, including the counts and previews shown on closed rows.
  const include = {
    _count: project.showResultsPublicly || project.showSelectionPublicly ? {
      select: { resultImages: project.showResultsPublicly, selectionImages: project.showSelectionPublicly },
    } : false,
    selectionImages: project.showSelectionPublicly ? {
      select: { path: true, thumbnail: true }, take: 3, orderBy: { importedAt: "desc" },
    } : false,
    resultImages: casting && project.showResultsPublicly ? {
      select: { path: true, thumbnail: true, isVideo: true }, take: 3, orderBy: { createdAt: "desc" },
    } : false,
    moodboardLinks: project.showMoodboardPublicly ? {
      select: { group: { select: {
        id: true, name: true, description: true,
        images: {
          orderBy: { createdAt: "desc" },
          select: { id: true, filename: true, path: true, thumbnail: true, width: true, height: true, isVideo: true, duration: true },
        },
      } } },
      orderBy: { order: "asc" },
    } : false,
    participants: project.showParticipantsPublicly ? {
      select: {
        id: true, name: true, role: true, notes: true,
        user: { select: { image: true } },
        images: { select: { thumbnail: true, path: true }, take: 1, orderBy: [{ createdAt: "desc" }, { id: "desc" }] },
      },
      orderBy: { name: "asc" },
    } : false,
    appointmentSlots: project.showAppointmentsPublicly ? {
      select: { id: true, startTime: true, endTime: true, responses: { select: { status: true } } },
      orderBy: { startTime: "asc" },
    } : false,
    callsheet: project.showCallsheetPublicly ? {
      select: {
        callTime: true, startTime: true, endTime: true, wrapTime: true,
        locationName: true, locationAddress: true, locationNotes: true,
        scheduleItems: { orderBy: { time: "asc" } },
      },
    } : false,
    contracts: project.showContractsPublicly ? {
      select: { id: true, title: true, content: true }, orderBy: { createdAt: "asc" },
    } : false,
  } satisfies Prisma.ProjectInclude;
  // Prisma loses nested selects for conditional includes. Every relation can be absent.
  type Released = { [K in keyof typeof include]: Exclude<typeof include[K], false> };
  const visible = await prisma.project.findUnique({
    where: { id: project.id, updatedAt: project.updatedAt },
    include,
  }) as Partial<Prisma.ProjectGetPayload<{ include: Released }>> | null;
  if (!visible) notFound();

  const results = visible._count?.resultImages ?? 0;
  const selection = visible._count?.selectionImages ?? 0;
  const groups = (visible.moodboardLinks ?? []).map(link => link.group).filter(group => group.images.length || group.description);
  const ideas = groups.flatMap(group => group.images);
  const team = visible.participants ?? [];
  const sheet = visible.callsheet;
  const times = sheet ? [
    { label: t.arrive, time: sheet.callTime },
    { label: dict.callsheet.start, time: sheet.startTime },
    { label: dict.callsheet.end, time: sheet.endTime },
    { label: t.wrap, time: sheet.wrapTime },
  ].filter((item): item is { label: string; time: Date } => item.time != null) : [];
  const hasSchedule = sheet && (times.length || sheet.locationName || sheet.locationAddress || sheet.locationNotes || sheet.scheduleItems.length);
  const cover = project.coverHidden ? null :
    project.brandingImage || project.owner.brandingImage || "/images/design/coastal-editorial.webp";
  const ownerName = project.owner.name || t.projectOwner;
  const description = project.description?.trim();
  const brief = casting?.text || description;
  const showApplication = !!casting || project.allowApplications;
  const callback = showApplication ? applicationPath(shortCode, casting?.code) : path;
  const loginHref = `/login?callbackUrl=${encodeURIComponent(callback)}`;
  const primaryGallery = casting ? null : results ? "results" : selection ? "selection" : null;
  const resultLabel = results === 1 ? t.viewOne : t.viewResults.replace("{count}", results.toLocaleString(locale));
  const selectionLabel = userHasAccess || project.allowGuestSelection ? t.choose : t.viewSelection;
  const owner = (
    <div className={styles.byline}>
      <Portrait name={ownerName} src={project.owner.image} />
      {t.by.replace("{name}", () => ownerName)}
    </div>
  );
  const gallery = groups.map(group => (
    <section key={group.id} className="space-y-2">
      <h3 className="text-xl font-bold">{group.name}</h3>
      {group.description && <p className="whitespace-pre-line text-slate-700">{group.description}</p>}
      {group.images.length > 0 && <PublicGallery images={group.images} layout={project.galleryLayout} />}
    </section>
  ));

  return (
    <div className={styles.page} style={brandStyle(project.brandingColor || project.owner.brandingColor)}>
      {project.isPublic && <GalleryVisit projectId={project.id} section="overview" />}
      <header className={styles.header}>
        <BrandMark />
        {userHasAccess ? (
          <Link href={`/project/${project.id}`}>{t.openProject}<ArrowRight aria-hidden="true" /></Link>
        ) : !session && (
          <Link href={loginHref}><LogIn aria-hidden="true" />{t.teamLogin}</Link>
        )}
      </header>

      <main id="overview">
        <section className={styles.hero} id={showApplication ? "casting" : undefined}>
          <div className={styles.intro}>
            {casting ? <p className={styles.casting}>{t.casting}</p> : owner}
            <h1 data-long={project.name.length > 42}>{project.name}</h1>
            {brief && (
              brief.length > 220 || brief.split("\n").length > 4 ? (
                <details className={styles.brief}>
                  <summary>
                    <span className={styles.excerpt}>{brief}</span>
                    <span className={styles.more}>{t.more}</span>
                    <span className={styles.less}>{t.less}</span>
                  </summary>
                </details>
              ) : <p className="whitespace-pre-line">{brief}</p>
            )}
            <div className={styles.facts}>
              {project.date && (
                <time dateTime={project.date.toISOString().slice(0, 10)}>
                  <Calendar aria-hidden="true" />
                  {project.date.toLocaleDateString(locale, { dateStyle: "long", timeZone: "UTC" })}
                </time>
              )}
              {(project.location || project.address) && (
                <p>
                  <MapPin aria-hidden="true" />
                  <span>{project.location || project.address}
                    {project.location && project.address && project.address !== project.location &&
                      <span className="block text-[0.85em] text-slate-600">{project.address}</span>}
                  </span>
                </p>
              )}
              {casting?.budgetCents != null && (
                <p><Banknote aria-hidden="true" /><CastingBudget cents={casting.budgetCents} inline /></p>
              )}
            </div>
            {(primaryGallery || showApplication) && (
              <div className={styles.actions}>
                {primaryGallery && (
                  <Button asChild className={styles.primary}>
                    <Link href={`${path}/${primaryGallery}`} prefetch={false}>
                      {primaryGallery === "results" ? resultLabel : selectionLabel}
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                )}
                {showApplication && (
                  <ApplicationForm
                    className={primaryGallery ? styles.secondary : styles.primary}
                    projectId={project.id}
                    projectName={project.name}
                    loginHref={loginHref}
                    castingCode={casting?.code}
                    maxImages={Number(process.env.MAX_APPLICATION_IMAGES) || 10}
                    siteKey={RECAPTCHA_SECRET_KEY ? NEXT_PUBLIC_RECAPTCHA_SITE_KEY : undefined}
                    initialData={{ name: session?.user?.name || undefined, email: session?.user?.email || undefined }}
                  />
                )}
              </div>
            )}
          </div>
          {cover && (
            <img className={styles.cover} data-size={project.coverSize} src={cover} alt="" fetchPriority="high"
              style={{ objectPosition: `${project.coverPositionX}% ${project.coverPositionY}%` }} />
          )}
        </section>

        {casting && ideas.length > 0 && (
          <details className={styles.featured} suppressHydrationWarning>
            <summary>
              <span className={styles.featuredTitle}>
                <strong>{t.ideas}</strong>
                <span className={styles.more}>
                  {ideas.length === 1 ? t.oneIdea : t.allIdeas.replace("{count}", ideas.length.toLocaleString(locale))}
                  <ArrowRight aria-hidden="true" />
                </span>
                <span className={styles.less}>{dict.common.close}<ChevronDown aria-hidden="true" /></span>
              </span>
              <Previews images={ideas} limit={4} />
            </summary>
            <div className={styles.content} id="moodboard">{gallery}</div>
          </details>
        )}
        {results > 0 && primaryGallery !== "results" && (
          <ProjectRow title={t.finalImages} hint={resultLabel} icon={ImageIcon} href={`${path}/results`}
            preview={<Previews images={visible.resultImages} />} />
        )}
        {selection > 0 && primaryGallery !== "selection" && (
          <ProjectRow title={dict.selection.title} icon={Images} href={`${path}/selection`}
            hint={selection === 1 ? t.oneShot : t.shots.replace("{count}", selection.toLocaleString(locale))}
            preview={<Previews images={visible.selectionImages} />} />
        )}
        {groups.length > 0 && !(casting && ideas.length) && (
          <ProjectRow id="moodboard" icon={ImageIcon} title={t.ideas} hint={t.inspiration}
            preview={<Previews images={ideas} />}>
            {gallery}
          </ProjectRow>
        )}
        {team.length > 0 && (
          <ProjectRow id="participants" icon={casting ? undefined : Users} title={t.team}
            hint={results ? t.credits : t.people} preview={
            <span className={styles.portraits}>
              {team.slice(0, 3).map(person =>
                <Portrait key={person.id} name={person.name} src={getParticipantPortrait(person)} />
              )}
            </span>
          }>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {team.map(person => (
                <li key={person.id} className="flex items-start gap-3">
                  <Portrait name={person.name} src={getParticipantPortrait(person)} />
                  <div>
                    <p className="font-bold">{person.name}</p>
                    {person.role && <p className="text-slate-700">{person.role}</p>}
                    {person.notes && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{person.notes}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </ProjectRow>
        )}
        {!!hasSchedule && sheet && (
          <ProjectRow id="callsheet" icon={Clock} title={t.day} hint={t.meeting}>
            <div className="grid gap-6 md:grid-cols-2">
              {times.length > 0 && (
                <div>
                  <h3 className="mb-3 font-bold">{t.essentialTimes}</h3>
                  <dl className="flex flex-wrap gap-x-8 gap-y-3">
                    {times.map(({ label, time }) => (
                      <div key={label}>
                        <dt className="text-sm text-slate-600">{label}</dt>
                        <dd className="font-semibold"><ScheduleTime date={time} /></dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
              {(sheet.locationName || sheet.locationAddress || sheet.locationNotes) && (
                <div>
                  <h3 className="mb-3 font-bold">{t.locationDetails}</h3>
                  <p>{sheet.locationName || project.location}</p>
                  <p>{sheet.locationAddress || project.address}</p>
                  {sheet.locationNotes && <p className="whitespace-pre-line text-slate-700">{sheet.locationNotes}</p>}
                </div>
              )}
            </div>
            {sheet.scheduleItems.length > 0 && (
              <div>
                <h3 className="mb-2 font-bold">{t.schedule}</h3>
                <ol className="divide-y">
                  {sheet.scheduleItems.map(item => (
                    <li key={item.id} className="flex flex-wrap gap-x-5 gap-y-1 py-3">
                      <ScheduleTime date={item.time} />
                      <div>
                        <p className="font-semibold">{item.activity}</p>
                        {item.notes && <p className="whitespace-pre-line text-slate-700">{item.notes}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </ProjectRow>
        )}
        {!!visible.appointmentSlots?.length && (
          <ProjectRow id="appointments" icon={CalendarDays} title={dict.project.appointmentSuggestions} hint={t.dates}>
            <AppointmentPublicList slots={visible.appointmentSlots.map(({ id, startTime, endTime, responses }) => ({
              id, startTime, endTime,
              accepted: responses.filter(r => r.status === "ACCEPTED").length,
              rejected: responses.filter(r => r.status === "REJECTED").length,
            }))} />
          </ProjectRow>
        )}
        {!!visible.contracts?.length && (
          <ProjectRow id="contracts" icon={FileText} title={dict.project.contracts} hint={t.agreements}>
            {visible.contracts.map(contract => (
              <article key={contract.id}>
                <h3 className="mb-2 text-lg font-bold">{contract.title}</h3>
                <p className="max-w-prose whitespace-pre-wrap">{contract.content}</p>
              </article>
            ))}
          </ProjectRow>
        )}
        {casting && description && description !== brief && (
          <ProjectRow id="description" icon={Info} title={t.about} hint={t.by.replace("{name}", () => ownerName)}>
            <p className="max-w-prose whitespace-pre-line">{description}</p>
          </ProjectRow>
        )}
      </main>
    </div>
  );
}

function ProjectRow({ title, icon: Icon, hint, preview, id, href, children }: {
  title: string;
  hint: string;
  icon?: LucideIcon;
  preview?: ReactNode;
  id?: string;
  href?: string;
  children?: ReactNode;
}) {
  const row = (
    <>
      {Icon ? <Icon aria-hidden="true" /> : preview}
      <strong>{title}</strong>
      {Icon && <span className={styles.hint}>{hint}</span>}
      {Icon && preview}
      {href ? <ArrowRight aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
    </>
  );
  if (href) return <Link className={styles.row} prefetch={false} href={href}>{row}</Link>;
  return (
    // The browser may already have opened the section for an incoming fragment link.
    <details suppressHydrationWarning>
      <summary className={styles.row} data-compact={!Icon}>{row}</summary>
      <div id={id} className={styles.content}>{children}</div>
    </details>
  );
}

function Previews({ images, limit = 3 }: {
  images?: { path: string; thumbnail: string | null; isVideo?: boolean }[];
  limit?: number;
}) {
  const previews = images?.filter(image => !image.isVideo || image.thumbnail).slice(0, limit);
  if (!previews?.length) return null;
  return (
    <span className={styles.previews}>
      {previews.map((image, index) => (
        <img key={index} src={imagePreviewSource(image)} loading="lazy" alt="" />
      ))}
    </span>
  );
}

function Portrait({ name, src }: { name: string; src?: string | null }) {
  return (
    <span className={styles.portrait} aria-hidden="true">
      {src ? <img src={src} alt="" loading="lazy" /> : profileInitials(name)}
    </span>
  );
}

function brandStyle(color: string | null) {
  if (!color || !/^#[0-9a-f]{6}$/i.test(color)) return;
  // Keep the text legible even when the studio's brand color is very light.
  const [r, g, b] = [1, 3, 5].map(i => {
    const channel = parseInt(color.slice(i, i + 2), 16) / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  });
  const light = .2126 * r + .7152 * g + .0722 * b > .18;
  return { "--button": color, "--ink": light ? "#000" : "#fff", "--project-accent": light ? "#111" : color } as CSSProperties;
}
