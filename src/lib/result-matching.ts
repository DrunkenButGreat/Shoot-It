// Exact stems first; only suggest a stripped export suffix when it identifies one selection image.
export function suggestVersions(
  images: { id: string; filename: string }[],
  files: { id: string; filename: string }[],
) {
  const stem = (s: string) =>
    s
      .normalize("NFC")
      .toLowerCase()
      .replace(/\.[^.]+$/, "")
      .trim();
  const lookup = new Map<string, string[]>();
  for (const i of images) {
    const k = stem(i.filename);
    lookup.set(k, [...(lookup.get(k) ?? []), i.id]);
  }
  return Object.fromEntries(
    files.flatMap((f) => {
      const k = stem(f.filename),
        ids =
          lookup.get(k) ??
          lookup.get(
            k.replace(
              /(?:[ _-]+(?:final|edit(?:ed)?|retouch(?:ed)?|web|v\d+))+$/i,
              "",
            ),
          );
      return ids?.length === 1 ? [[f.id, ids[0]]] : [];
    }),
  );
}
