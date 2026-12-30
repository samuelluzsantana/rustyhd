import { invoke, convertFileSrc } from "@tauri-apps/api/core";
import type {
  AppContext,
  CinemaLibrary,
  ClearCacheResult,
  CopyMoveResult,
  DirListing,
  DriveInfo,
  FileEntry,
  FolderSizeResult,
  HashResult,
  HdOverview,
  ImdbCandidate,
  ItemDetails,
  MediaMetadata,
  PersistedState,
  Preferences,
  SearchResult,
  TextPreviewResult,
  WatchHistoryEntry,
} from "./types";

const thumbMemoryCache = new Map<string, string>();
const thumbInFlight = new Map<string, Promise<string | null>>();
let cinemaLibraryCache: CinemaLibrary | null = null;

export function getCachedCinemaLibrary(): CinemaLibrary | null {
  return cinemaLibraryCache;
}

export function setCachedCinemaLibrary(lib: CinemaLibrary | null) {
  cinemaLibraryCache = lib;
}

export function getCachedThumbUrl(path: string): string | null {
  return thumbMemoryCache.get(path) ?? null;
}

export function clearThumbMemoryCache() {
  thumbMemoryCache.clear();
  thumbInFlight.clear();
}

export async function loadThumbnailUrl(path: string): Promise<string | null> {
  if (thumbMemoryCache.has(path)) {
    return thumbMemoryCache.get(path)!;
  }
  const existing = thumbInFlight.get(path);
  if (existing) {
    return existing;
  }
  const promise = invoke<string>("get_thumbnail", { path })
    .then((localJpg) => {
      const url = convertFileSrc(localJpg);
      thumbMemoryCache.set(path, url);
      return url;
    })
    .catch(() => null)
    .finally(() => {
      thumbInFlight.delete(path);
    });

  thumbInFlight.set(path, promise);
  return promise;
}

export function toAssetUrl(localPath: string): string {
  return convertFileSrc(localPath);
}

export const api = {
  getAppContext: () => invoke<AppContext>("get_app_context"),
  listDrives: () => invoke<DriveInfo[]>("list_drives"),
  listDirectory: (path: string, showHidden: boolean) =>
    invoke<DirListing>("list_directory", { path, showHidden }),
  getHdOverview: (root?: string) =>
    invoke<HdOverview>("get_hd_overview", { root: root ?? null }),
  searchFiles: (root: string, query: string, maxResults = 200) =>
    invoke<SearchResult>("search_files", { root, query, maxResults }),
  getItemDetails: (path: string) =>
    invoke<ItemDetails>("get_item_details", { path }),
  calculateFolderSize: (path: string) =>
    invoke<FolderSizeResult>("calculate_folder_size", { path }),
  calculateHashes: (path: string) =>
    invoke<HashResult>("calculate_hashes", { path }),
  readTextPreview: (path: string) =>
    invoke<TextPreviewResult>("read_text_preview", { path }),
  openItem: (path: string) => invoke<void>("open_item", { path }),
  revealInExplorer: (path: string) =>
    invoke<void>("reveal_in_explorer", { path }),
  createFolder: (parent: string, name: string) =>
    invoke<string>("create_folder", { parent, name }),
  renameItem: (path: string, newName: string) =>
    invoke<string>("rename_item", { path, newName }),
  copyOrMoveItems: (sources: string[], destDir: string, isMove: boolean) =>
    invoke<CopyMoveResult>("copy_or_move_items", { sources, destDir, isMove }),
  deleteToTrash: (paths: string[]) =>
    invoke<void>("delete_to_trash", { paths }),
  setItemTags: (path: string, tags: string[]) =>
    invoke<PersistedState>("set_item_tags", { path, tags }),
  togglePin: (path: string, label: string) =>
    invoke<PersistedState>("toggle_pin", { path, label }),
  reorderPinned: (pinned: import("./types").PinnedItem[]) =>
    invoke<PersistedState>("reorder_pinned", { pinned }),
  savePreferences: (preferences: Preferences) =>
    invoke<PersistedState>("save_preferences", { preferences }),
  setWindowBackdrop: (r: number, g: number, b: number, a: number) =>
    invoke<void>("set_window_backdrop", { r, g, b, a }),
  clearThumbnailCache: () =>
    invoke<ClearCacheResult>("clear_thumbnail_cache"),
  listTaggedItems: (tag: string) =>
    invoke<FileEntry[]>("list_tagged_items", { tag }),
  getCinemaLibrary: (root?: string, forceRefresh = false) =>
    invoke<CinemaLibrary>("get_cinema_library", {
      root: root ?? null,
      forceRefresh,
    }).then((lib) => {
      if (!root) cinemaLibraryCache = lib;
      else cinemaLibraryCache = lib;
      return lib;
    }),
  fetchMediaMetadata: (params: {
    itemKey: string;
    localTitle: string;
    year?: string | null;
    mediaType: "movie" | "series";
    imdbIdOverride?: string | null;
    forceRefresh?: boolean;
    localSeasons?: number[];
  }) =>
    invoke<MediaMetadata>("fetch_media_metadata", {
      itemKey: params.itemKey,
      localTitle: params.localTitle,
      year: params.year ?? null,
      mediaType: params.mediaType,
      imdbIdOverride: params.imdbIdOverride ?? null,
      forceRefresh: params.forceRefresh ?? false,
      localSeasons: params.localSeasons ?? null,
    }),
  searchImdbCandidates: (query: string, mediaType?: "movie" | "series") =>
    invoke<ImdbCandidate[]>("search_imdb_candidates", {
      query,
      mediaType: mediaType ?? null,
    }),
  recordWatchEvent: (params: {
    path: string;
    itemKey: string;
    title: string;
    mediaType: "movie" | "series";
    season?: number | null;
    episode?: number | null;
    watched: boolean;
  }) =>
    invoke<WatchHistoryEntry[]>("record_watch_event", {
      path: params.path,
      itemKey: params.itemKey,
      title: params.title,
      mediaType: params.mediaType,
      season: params.season ?? null,
      episode: params.episode ?? null,
      watched: params.watched,
    }),
};
