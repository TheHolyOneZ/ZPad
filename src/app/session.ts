export function parseSession(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const p of data) {
      if (typeof p !== "string" || !p || seen.has(p)) continue;
      seen.add(p);
      out.push(p);
    }
    return out;
  } catch {
    return [];
  }
}

export function splitSessionPaths(paths: string[], exists: boolean[]) {
  const present: string[] = [];
  const missing: string[] = [];
  paths.forEach((p, i) => (exists[i] === false ? missing : present).push(p));
  return { present, missing };
}

export function baseName(path: string): string {
  return path.replace(/\\/g, "/").split("/").pop() || path;
}

export function describeMissing(missing: string[]): { title: string; message: string } | null {
  if (missing.length === 0) return null;
  const names = missing.map(baseName);
  const shown = names.slice(0, 3).join(", ");
  const extra = names.length > 3 ? ` and ${names.length - 3} more` : "";
  return {
    title: missing.length === 1 ? "A file from last time is gone" : `${missing.length} files from last time are gone`,
    message: `${shown}${extra} ${missing.length === 1 ? "was" : "were"} moved, renamed or deleted, so ZPad skipped ${missing.length === 1 ? "it" : "them"}.`,
  };
}
