import type { FileCategory, FileEntry, FilterKey, SortDir, SortField } from "./types";

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  const decimals = i === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return `${value.toFixed(decimals)} ${units[i]}`;
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || !Number.isFinite(seconds)) return "—";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${m.toString().padStart(2, "0")}m`;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatDate(ms: number): string {
  if (!ms) return "—";
  const now = Date.now();
  const diff = now - ms;
  const mins = Math.floor(diff / 60_000);
  if (diff >= 0 && mins < 1) return "agora mesmo";
  if (diff >= 0 && mins < 60) return `há ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (diff >= 0 && hrs < 24) return `há ${hrs} h`;
  const days = Math.floor(hrs / 24);
  if (diff >= 0 && days < 7) return `há ${days} d`;
  const d = new Date(ms);
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getTypeLabel(entry: FileEntry): string {
  if (entry.is_dir) return "Pasta";
  const ext = entry.extension ? entry.extension.toUpperCase() : "";
  const map: Record<FileCategory, string> = {
    folder: "Pasta",
    movie: ext ? `Filme (${ext})` : "Filme",
    series: ext ? `Série (${ext})` : "Série",
    video: ext ? `Vídeo ${ext}` : "Vídeo",
    image: ext ? `Imagem ${ext}` : "Imagem",
    audio: ext ? `Áudio ${ext}` : "Áudio",
    archive: ext ? `Arquivo ${ext}` : "Compactado",
    code: ext ? `Código ${ext}` : "Código",
    document: ext ? `Doc ${ext}` : "Documento",
    other: ext ? `Arquivo ${ext}` : "Arquivo",
  };
  return map[entry.category] ?? "Arquivo";
}

export function supportsThumbnail(entry: FileEntry): boolean {
  if (entry.is_dir) return false;
  return (
    entry.category === "movie" ||
    entry.category === "series" ||
    entry.category === "video" ||
    entry.category === "image"
  );
}

export function isTextPreviewable(entry: FileEntry): boolean {
  if (entry.is_dir) return false;
  return [
    "txt",
    "md",
    "srt",
    "ass",
    "vtt",
    "json",
    "toml",
    "yaml",
    "yml",
    "ini",
    "inf",
    "cfg",
    "bat",
    "ps1",
    "sh",
    "py",
    "rs",
    "ts",
    "tsx",
    "js",
    "jsx",
    "html",
    "css",
    "xml",
    "csv",
    "log",
  ].includes(entry.extension.toLowerCase());
}

export function getDisplayTitle(entry: FileEntry): string {
  return entry.parsed_title || entry.name;
}

export function getParentPath(path: string): string | null {
  const clean = path.replace(/[\\/]+$/, "");
  if (/^[A-Za-z]:$/.test(clean)) return null;
  const idx = Math.max(clean.lastIndexOf("\\"), clean.lastIndexOf("/"));
  if (idx < 0) return null;
  const parent = clean.slice(0, idx);
  if (/^[A-Za-z]:$/.test(parent)) return parent + "\\";
  return parent;
}

export function getPathBaseName(path: string): string {
  const clean = path.replace(/[\\/]+$/, "");
  if (/^[A-Za-z]:$/.test(clean)) return clean + "\\";
  const idx = Math.max(clean.lastIndexOf("\\"), clean.lastIndexOf("/"));
  return idx >= 0 ? clean.slice(idx + 1) : clean;
}

export function splitBreadcrumbs(path: string): Array<{ label: string; path: string }> {
  const normalized = path.replace(/\//g, "\\").replace(/\\+$/, "");
  const parts = normalized.split("\\").filter(Boolean);
  const crumbs: Array<{ label: string; path: string }> = [];
  parts.forEach((part, idx) => {
    const full = idx === 0 ? `${part}\\` : parts.slice(0, idx + 1).join("\\");
    crumbs.push({ label: part, path: full });
  });
  return crumbs;
}

export function matchesFilter(entry: FileEntry, filter: FilterKey): boolean {
  if (filter === "all") return true;
  if (filter === "folder") return entry.is_dir;
  if (filter === "movie") return entry.category === "movie" || entry.category === "video";
  if (filter === "series") return entry.category === "series";
  if (filter === "image") return entry.category === "image";
  if (filter === "other") {
    return (
      !entry.is_dir &&
      entry.category !== "movie" &&
      entry.category !== "video" &&
      entry.category !== "series" &&
      entry.category !== "image"
    );
  }
  return true;
}

export function sortEntries(
  entries: FileEntry[],
  field: SortField,
  dir: SortDir,
  folderSizes: Record<string, number>
): FileEntry[] {
  const mult = dir === "asc" ? 1 : -1;
  return [...entries].sort((a, b) => {
    if (a.is_dir !== b.is_dir) return a.is_dir ? -1 : 1;
    let cmp = 0;
    if (field === "name") {
      cmp = a.name.localeCompare(b.name, "pt-BR", { numeric: true, sensitivity: "base" });
    } else if (field === "date") {
      cmp = a.modified_ms - b.modified_ms;
    } else if (field === "size") {
      const sa = a.is_dir ? folderSizes[a.path] ?? -1 : a.size;
      const sb = b.is_dir ? folderSizes[b.path] ?? -1 : b.size;
      cmp = sa - sb;
    } else if (field === "type") {
      cmp = getTypeLabel(a).localeCompare(getTypeLabel(b), "pt-BR");
    }
    if (cmp === 0) {
      cmp = a.name.localeCompare(b.name, "pt-BR", { numeric: true, sensitivity: "base" });
    }
    return cmp * mult;
  });
}

export function normalizePathKey(path: string): string {
  return path.toLowerCase().replace(/[\\/]+$/, "");
}
