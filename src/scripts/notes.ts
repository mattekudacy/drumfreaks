/** What a release changed, from its notes on GitHub. */

const MOST = 16;

/** The bullets under "## Highlights" if the notes have that heading, else the
 *  titles of the merged pull requests GitHub lists, without version bumps, roadmap edits and installer plumbing. */
export function highlights(body: string): string[] {
  const lines = body.split(/\r?\n/);
  const start = lines.findIndex((l) => /^##\s+highlights/i.test(l));
  let picked = lines;
  if (start >= 0) {
    const rest = lines.slice(start + 1);
    const end = rest.findIndex((l) => l.startsWith("## "));
    picked = end < 0 ? rest : rest.slice(0, end);
  }
  return picked
    .filter((l) => /^\s*[*-]\s+/.test(l))
    .map((l) => l.replace(/^\s*[*-]\s+/, "").replace(/\s+by @\S+ in \S+$/, "").replace(/[*`]/g, "").trim())
    .filter((l) => l && !/^(release \d|roadmap|ci\b)|\binstaller\b/i.test(l))
    .slice(0, MOST);
}
