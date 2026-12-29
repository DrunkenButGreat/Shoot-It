import { getPublicUrl } from "@/lib/public-url";

export function applicationPath(shortCode: string, code?: string) {
  return `/p/${shortCode}${code ? `?casting=${code}` : ""}#casting`;
}

export async function castingUrl(shortCode: string, code: string) {
  return `${await getPublicUrl()}${applicationPath(shortCode, code)}`;
}
