import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/auth/ProfileForm";
import { ModelActivity } from "@/components/auth/ModelActivity";
import { getOwnProfile } from "@/lib/user-profile";

export default async function ProfilePage() {
  const id = (await auth())?.user?.id;
  if (!id) redirect("/login");
  const user = await getOwnProfile(id);
  if (!user) redirect("/login");

  return (
    <main className="mx-auto max-w-[1500px]">
      <ProfileForm initial={user}>
        {user.profileType === "MODEL" && (
          <ModelActivity userId={id} email={user.email} />
        )}
      </ProfileForm>
    </main>
  );
}
