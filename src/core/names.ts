/** Shows a person's name with a capital first letter on each word ("ethan dooling" → "Ethan Dooling"). Names already typed with capitals are left alone. */
export function displayName(name?: string | null): string {
  const n = (name ?? '').trim();
  if (!n || n !== n.toLowerCase()) return n;
  return n.replace(/(^|[\s'-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}
