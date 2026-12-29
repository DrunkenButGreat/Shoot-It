import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { CastingBudget } from "@/components/applications/CastingBudget";
import { BrandMark } from "@/components/layout/BrandMark";
import { Button } from "@/components/ui/button";
import { applicationPath } from "@/lib/casting";
import { getDictionary, getLocale } from "@/lib/i18n";
import { getPublicProfile } from "@/lib/user-profile";
import { profileInitials } from "@/lib/utils";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const locale = getLocale(await cookies());
  const [profile, dict] = await Promise.all([
    getPublicProfile(id),
    getDictionary(locale),
  ]);
  if (!profile) notFound();

  const name = profile.name || dict.profile.title;
  const projects = profile.ownedProjects;
  return (
    <div className="flex-1 bg-background text-slate-950">
      <header className="border-b bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
          <BrandMark />
          <LanguageSwitcher />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 [overflow-wrap:anywhere] sm:px-8 sm:py-10">
        <div className="mb-8 flex items-center gap-4 sm:gap-5">
          <span
            aria-hidden="true"
            className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-blue-100 text-xl font-bold text-blue-950 sm:h-20 sm:w-20 sm:text-3xl"
          >
            {profileInitials(name)}
          </span>
          <h1 className="text-3xl font-bold sm:text-4xl">{name}</h1>
        </div>
        <h2 className="mb-5 flex items-center gap-3 text-2xl font-bold">
          {dict.publicProfile.projects}
          <span className="rounded-full bg-slate-200 px-2.5 py-1 text-sm font-semibold text-slate-700">
            {projects.length}
          </span>
        </h2>
        {!projects.length && (
          <p className="studio-panel p-6 text-slate-600">
            {dict.publicProfile.empty}
          </p>
        )}
        <div className="grid gap-6 md:grid-cols-2">
          {projects.map((project) => {
            const cover = project.coverHidden
              ? null
              : project.brandingImage || profile.brandingImage;
            const brief = project.casting?.text || project.description;
            return (
              <article
                key={project.shortCode}
                className="studio-panel flex min-w-0 flex-col overflow-hidden"
              >
                {cover && (
                  <img
                    src={cover}
                    alt=""
                    loading="lazy"
                    className="aspect-[2/1] w-full object-cover"
                    style={{
                      objectPosition: `${project.coverPositionX}% ${project.coverPositionY}%`,
                    }}
                  />
                )}
                <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
                  <h3 className="text-2xl font-bold">{project.name}</h3>
                  {(project.date || project.location) && (
                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                      {project.date && (
                        <time
                          className="flex items-center gap-2"
                          dateTime={project.date.toISOString().slice(0, 10)}
                        >
                          <CalendarDays
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0"
                          />
                          {project.date.toLocaleDateString(locale, {
                            dateStyle: "long",
                            timeZone: "UTC",
                          })}
                        </time>
                      )}
                      {project.location && (
                        <span className="flex min-w-0 items-center gap-2">
                          <MapPin
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0"
                          />
                          {project.location}
                        </span>
                      )}
                    </div>
                  )}
                  {project.casting && (
                    <CastingBudget cents={project.casting.budgetCents} />
                  )}
                  {brief && (
                    <p className="line-clamp-3 text-slate-700">{brief}</p>
                  )}
                  <Button asChild className="mt-auto font-semibold">
                    <Link
                      href={applicationPath(
                        project.shortCode,
                        project.casting?.code,
                      )}
                      prefetch={false}
                    >
                      {dict.applications.applyNow}
                      <span className="sr-only"> {project.name}</span>
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
