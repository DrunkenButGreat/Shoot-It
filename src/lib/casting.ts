import { getPublicUrl } from "@/lib/public-url";

export async function castingUrl(shortCode: string, code: string) {
  return `${await getPublicUrl()}/p/${shortCode}?casting=${code}#casting`;
}
