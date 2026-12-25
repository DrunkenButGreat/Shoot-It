import { auth } from "@/auth";
import { ModelListContent } from "@/components/applications/ApplicationsContent";
import { getDictionary, getLocale } from "@/lib/i18n";
import { getModelDirectory } from "@/lib/model-list";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function ModelsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [dict, entries] = await Promise.all([
    getDictionary(getLocale(await cookies())),
    getModelDirectory(session.user.id),
  ]);

  return (
    <main className="mx-auto max-w-[1500px] space-y-6">
      <div>
        <h1 className="studio-page-title">{dict.casting.title}</h1>
        <p className="studio-page-subtitle">{dict.casting.description}</p>
      </div>
      <ModelListContent entries={entries} />
    </main>
  );
}
