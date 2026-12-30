export type FileCategory =
  | "folder"
  | "movie"
  | "series"
  | "video"
  | "image"
  | "audio"
  | "archive"
  | "code"
  | "document"
  | "other";

export type ViewMode = "catalog" | "grid" | "list";
export type AccentTheme = "violet" | "rust" | "ice";
export type SortField = "name" | "date" | "size" | "type";
export type SortDir = "asc" | "desc";
export type FilterKey = "all" | "movie" | "series" | "image" | "folder" | "other";

export type TabTarget =
  | { kind: "home" }
  | { kind: "folder"; path: string }
  | { kind: "tag"; tag: string };

export interface BrowserTab {
  id: string;
  target: TabTarget;
  title: string;
  history: TabTarget[];
  historyIndex: number;
}

export interface PinnedItem {
  label: string;
  path: string;
  icon: string;
}

export interface ThemeColors {
  bg: string;      // Fundo
  line: string;    // Linhas
  hover: string;   // Hover
  active: string;  // Ativo / Pressed
  accent: string;  // Destaque
  text: string;    // Texto
  dim: string;     // Legendas
}

export interface Preferences {
  theme_id: string;
  custom_colors: ThemeColors | null;
  accent?: string;
  glass_opacity: number;
  show_hidden: boolean;
  default_view: ViewMode;
  show_inspector: boolean;
}

export interface PersistedState {
  pinned: PinnedItem[];
  tags: Record<string, string[]>;
  preferences: Preferences;
}

export interface AppContext {
  hd_root: string;
  hd_label: string;
  data_dir: string;
  ffmpeg_available: boolean;
  ffprobe_available: boolean;
  state: PersistedState;
}

export interface DriveInfo {
  name: string;
  mount_point: string;
  file_system: string;
  total_bytes: number;
  available_bytes: number;
  used_bytes: number;
  is_removable: boolean;
  is_current_hd: boolean;
}

export interface FileEntry {
  name: string;
  path: string;
  is_dir: boolean;
  size: number;
  modified_ms: number;
  created_ms: number;
  extension: string;
  category: FileCategory;
  parsed_title: string | null;
  parsed_year: string | null;
  is_hidden: boolean;
  child_count: number | null;
}

export interface DirListing {
  path: string;
  entries: FileEntry[];
  elapsed_ms: number;
  total_size: number;
}

export interface CategoryCounts {
  total: number;
  folders: number;
  movies: number;
  series: number;
  videos: number;
  images: number;
  audio: number;
  archives: number;
  documents: number;
  code: number;
  other: number;
}

export interface HdOverview {
  hd_root: string;
  hd_label: string;
  drive: DriveInfo | null;
  counts: CategoryCounts;
  root_folders: FileEntry[];
  movies: FileEntry[];
  series: FileEntry[];
  images: FileEntry[];
  elapsed_ms: number;
}

export interface SearchResult {
  query: string;
  entries: FileEntry[];
  elapsed_ms: number;
  truncated: boolean;
}

export interface VideoMeta {
  duration_secs: number | null;
  width: number | null;
  height: number | null;
  video_codec: string | null;
  audio_codec: string | null;
  audio_tracks: string[];
  subtitle_tracks: string[];
}

export interface ItemDetails {
  entry: FileEntry;
  image_dimensions: [number, number] | null;
  video_meta: VideoMeta | null;
  folder_direct_items: number | null;
}

export interface FolderSizeResult {
  path: string;
  total_bytes: number;
  file_count: number;
  dir_count: number;
  elapsed_ms: number;
}

export interface HashResult {
  path: string;
  md5: string;
  sha256: string;
  elapsed_ms: number;
}

export interface TextPreviewResult {
  path: string;
  content: string;
  truncated: boolean;
  total_bytes: number;
}

export interface CopyMoveResult {
  succeeded: string[];
  failed: string[];
}

export interface ClearCacheResult {
  removed_files: number;
  freed_bytes: number;
}

export interface ClipboardState {
  paths: string[];
  isMove: boolean;
}

export interface TagDef {
  id: string;
  label: string;
  color: string;
}

export const TAG_DEFS: TagDef[] = [
  { id: "red", label: "Vermelho", color: "#f87171" },
  { id: "orange", label: "Laranja", color: "#fb923c" },
  { id: "yellow", label: "Amarelo", color: "#facc15" },
  { id: "green", label: "Verde", color: "#4ade80" },
  { id: "blue", label: "Azul", color: "#60a5fa" },
  { id: "purple", label: "Roxo", color: "#c084fc" },
  { id: "gray", label: "Cinza", color: "#94a3b8" },
];
