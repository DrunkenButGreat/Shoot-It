import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/auth/ProfileForm";
import { ModelActivity } from "@/components/auth/ModelActivity";
import { getOwnProfile } from "@/lib/user-profile";
import { getPublicUrl } from "@/lib/public-url";

export default async function ProfilePage() {
  const id = (await auth())?.user?.id;
  if (!id) redirect("/login");
  const [user, origin] = await Promise.all([getOwnProfile(id), getPublicUrl()]);
  if (!user) redirect("/login");

  return (
    <main className="mx-auto max-w-[1500px]">
      <ProfileForm initial={user} publicProfileUrl={`${origin}/u/${id}`}>
        {user.profileType === "MODEL" && (
          <ModelActivity userId={id} email={user.email} />
        )}
      </ProfileForm>
    </main>
  );
}
