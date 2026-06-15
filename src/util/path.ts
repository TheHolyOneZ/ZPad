

export function basename(p: string): string {
  return normalizeSeparators(p).split("/").pop() ?? p;
}

export function dirname(p: string): string {
  const parts = normalizeSeparators(p).split("/");
  parts.pop();
  return parts.join("/") || "/";
}

export function normalizeSeparators(p: string): string {
  return p.replace(/\\/g, "/");
}

export function isAbsolute(p: string): boolean {
  if (!p) return false;
  if (p.startsWith("/")) return true;

  if (/^[a-zA-Z]:[\\/]/.test(p)) return true;
  if (p.startsWith("\\\\") || p.startsWith("//")) return true;
  return false;
}

export function expandHome(p: string, home: string): string {
  if (p === "~") return home;
  if (p.startsWith("~/") || p.startsWith("~\\")) return joinPath(home, p.slice(2));
  return p;
}

function joinPath(a: string, b: string): string {
  const aN = normalizeSeparators(a).replace(/\/+$/, "");
  const bN = normalizeSeparators(b).replace(/^\/+/, "");
  return `${aN}/${bN}`;
}


export function resolveRelative(p: string, anchorFile: string | null): string | null {
  if (!p) return null;
  const norm = normalizeSeparators(p);
  if (isAbsolute(norm)) return norm;
  if (!anchorFile) return null;
  const anchorDir = dirname(anchorFile);
  return collapseDots(joinPath(anchorDir, norm));
}

function collapseDots(p: string): string {
  const parts = p.split("/");
  const out: string[] = [];
  for (const part of parts) {
    if (part === "." || part === "") {
      if (out.length === 0) out.push(part);
      continue;
    }
    if (part === "..") {
      if (out.length > 0 && out[out.length - 1] !== ".." && out[out.length - 1] !== "") {
        out.pop();
      } else {
        out.push("..");
      }
      continue;
    }
    out.push(part);
  }
  return out.join("/") || "/";
}
