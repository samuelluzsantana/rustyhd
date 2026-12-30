import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { FolderOpen, Search, X } from "lucide-react";
import { api, clearThumbMemoryCache } from "./api";
import type {
  AeroPresetId,
  AppContext,
  BrowserTab,
  ClipboardState,
  DriveInfo,
  FileEntry,
  FilterKey,
  HdOverview,
  Preferences,
  SortDir,
  SortField,
  TabTarget,
  ViewMode,
} from "./types";
import { TAG_DEFS } from "./types";
import {
  formatBytes,
  getParentPath,
  getPathBaseName,
  matchesFilter,
  normalizePathKey,
  sortEntries,
} from "./utils";
import { computeThemeCssVars, getAeroPreset, normalizeAeroPreset, resolveTheme } from "./themes";
import { AeroBackdrop } from "./components/AeroBackdrop";
import { TitleBar } from "./components/TitleBar";
import { NavBar } from "./components/NavBar";
import { Sidebar } from "./components/Sidebar";
import { Toolbar } from "./components/Toolbar";
import { HomeOverview } from "./components/HomeOverview";
import { Ps2HomeView } from "./components/ps2/Ps2HomeView";
import { Ps2Rods } from "./components/ps2/Ps2Visuals";
import { Ps2IntroOverlay } from "./components/ps2/Ps2IntroOverlay";
import { CinemaView } from "./components/CinemaView";

const Ps2MemoryCard3DEasterEgg = React.lazy(
  () => import("./components/ps2/Ps2MemoryCard3DEasterEgg")
);
import { FileGridView } from "./components/FileGridView";
import { FileListView } from "./components/FileListView";
import { InspectorPane } from "./components/InspectorPane";
import { QuickLookModal } from "./components/QuickLookModal";
import { ContextMenu } from "./components/ContextMenu";
import { SettingsModal } from "./components/SettingsModal";
import { StatusBar } from "./components/StatusBar";

function makeTabId(): string {
  return `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getTargetTitle(target: TabTarget, hdLabel: string): string {
  if (target.kind === "home") return hdLabel || "Início";
  if (target.kind === "cinema") return "Cinema";
  if (target.kind === "tag") {
    const t = TAG_DEFS.find((x) => x.id === target.tag);
    return t ? `Tag: ${t.label}` : `Tag: ${target.tag}`;
  }
  return getPathBaseName(target.path);
}

const DEFAULT_PREFS: Preferences = {
  theme_id: "normal",
  font_family: "geist",
  custom_colors: null,
  accent: "violet",
  glass_opacity: 0.82,
  show_hidden: false,
  default_view: "catalog",
  show_inspector: true,
  show_sidebar: true,
  ps2_intro_enabled: true,
  aero_preset: "ceu",
  aero_effects: true,
};

function readStoredPanelFlag(key: string, fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === "1") return true;
    if (raw === "0") return false;
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function writeStoredPanelFlag(key: string, value: boolean) {
  try {
    window.localStorage.setItem(key, value ? "1" : "0");
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [ctx, setCtx] = useState<AppContext | null>(null);
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    readStoredPanelFlag("rustyhd.show_sidebar", true)
  );
  const [isMaximized, setIsMaximized] = useState(false);

  const [tabs, setTabs] = useState<BrowserTab[]>([
    {
      id: "tab-initial",
      target: { kind: "home" },
      title: "Início",
      history: [{ kind: "home" }],
      historyIndex: 0,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState("tab-initial");

  const [overview, setOverview] = useState<HdOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [listingElapsed, setListingElapsed] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const [filter, setFilter] = useState<FilterKey>("all");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [viewMode, setViewMode] = useState<ViewMode>("catalog");
  const [showInspector, setShowInspector] = useState<boolean>(() =>
    readStoredPanelFlag("rustyhd.show_inspector", true)
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [searchAllHd, setSearchAllHd] = useState(false);
  const [searchResults, setSearchResults] = useState<FileEntry[] | null>(null);
  const [searchElapsed, setSearchElapsed] = useState<number | null>(null);
  const [searchTruncated, setSearchTruncated] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [folderSizes, setFolderSizes] = useState<Record<string, number>>({});
  const [calculatingSizes, setCalculatingSizes] = useState<Set<string>>(new Set());

  const [clipboard, setClipboard] = useState<ClipboardState | null>(null);
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");

  const [quickLookEntry, setQuickLookEntry] = useState<FileEntry | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bigPicture, setBigPicture] = useState(false);
  const [surpriseTrigger, setSurpriseTrigger] = useState(0);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderDraft, setNewFolderDraft] = useState("");
  const [ps2Crt, setPs2Crt] = useState(true);
  const [ps2Booting, setPs2Booting] = useState(false);
  const [ps2Mc3dOpen, setPs2Mc3dOpen] = useState(false);
  const prevThemeIdRef = useRef<string | null>(null);
  const hasInitializedCtxRef = useRef(false);

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    entry: FileEntry;
  } | null>(null);

  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string, error = false) => {
    setToast({ msg, error });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const prefs = ctx?.state.preferences ?? DEFAULT_PREFS;
  const aeroPreset = normalizeAeroPreset(prefs.aero_preset);
  const resolvedTheme = useMemo(
    () =>
      resolveTheme(
        prefs.theme_id ?? "normal",
        prefs.custom_colors,
        prefs.glass_opacity ?? 0.82,
        aeroPreset
      ),
    [prefs.theme_id, prefs.custom_colors, prefs.glass_opacity, aeroPreset]
  );
  const isPs2 = resolvedTheme.styleKind === "ps2";
  const isAero = resolvedTheme.styleKind === "frutiger-aero";

  // Trigger PS2 3D intro when switching from a non-PS2 theme to PS2 (if enabled)
  useEffect(() => {
    if (!hasInitializedCtxRef.current) return;
    const cur = prefs.theme_id ?? "normal";
    if (prevThemeIdRef.current !== "ps2" && cur === "ps2" && (prefs.ps2_intro_enabled ?? true)) {
      setPs2Booting(true);
    }
    if (cur !== "ps2") {
      setPs2Mc3dOpen(false);
    }
    prevThemeIdRef.current = cur;
  }, [prefs.theme_id, prefs.ps2_intro_enabled]);

  // Sync native Windows Acrylic/Mica backdrop tint with active WinRust theme
  useEffect(() => {
    const [r, g, b, a] = resolvedTheme.backdropRgba;
    api.setWindowBackdrop(r, g, b, a).catch(() => {});
  }, [resolvedTheme.backdropRgba[0], resolvedTheme.backdropRgba[1], resolvedTheme.backdropRgba[2], resolvedTheme.backdropRgba[3]]);

  const tagsMap = ctx?.state.tags ?? {};
  const pinned = ctx?.state.pinned ?? [];

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  const currentDrive = useMemo(
    () => drives.find((d) => d.is_current_hd) ?? overview?.drive ?? drives[0] ?? null,
    [drives, overview?.drive]
  );

  // Sync window maximize state
  useEffect(() => {
    const win = getCurrentWindow();
    win.isMaximized().then(setIsMaximized).catch(() => {});
    const unlistenPromise = win.onResized(() => {
      win.isMaximized().then(setIsMaximized).catch(() => {});
    });
    return () => {
      unlistenPromise.then((fn) => fn()).catch(() => {});
    };
  }, []);

  // Load initial app context + drives + overview
  useEffect(() => {
    (async () => {
      try {
        const [context, driveList] = await Promise.all([
          api.getAppContext(),
          api.listDrives(),
        ]);
        setCtx(context);
        setDrives(driveList);
        setViewMode(context.state.preferences.default_view);
        const savedSidebar = context.state.preferences.show_sidebar ?? true;
        const savedInspector = context.state.preferences.show_inspector;
        setSidebarOpen(savedSidebar);
        setShowInspector(savedInspector);
        writeStoredPanelFlag("rustyhd.show_sidebar", savedSidebar);
        writeStoredPanelFlag("rustyhd.show_inspector", savedInspector);
        const initialThemeId = context.state.preferences.theme_id ?? "normal";
        const introEnabled = context.state.preferences.ps2_intro_enabled ?? true;
        prevThemeIdRef.current = initialThemeId;
        hasInitializedCtxRef.current = true;
        if (initialThemeId === "ps2" && introEnabled) {
          setPs2Booting(true);
        }
        setTabs((prev) =>
          prev.map((t) =>
            t.id === "tab-initial"
              ? { ...t, title: context.hd_label || "Início" }
              : t
          )
        );
      } catch (e) {
        showToast(`Erro ao inicializar: ${String(e)}`, true);
      }
    })();
  }, [showToast]);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const ov = await api.getHdOverview(ctx?.hd_root);
      setOverview(ov);
      setListingElapsed(ov.elapsed_ms);
    } catch (e) {
      showToast(`Erro ao ler resumo do HD: ${String(e)}`, true);
    } finally {
      setOverviewLoading(false);
    }
  }, [ctx?.hd_root, showToast]);

  const loadCurrentTarget = useCallback(async () => {
    if (!ctx) return;
    const t = activeTab.target;
    setSelectedPaths(new Set());
    setRenamingPath(null);

    if (t.kind === "home") {
      await loadOverview();
      return;
    }

    if (t.kind === "cinema") {
      return;
    }

    setLoading(true);
    try {
      if (t.kind === "folder") {
        const listing = await api.listDirectory(t.path, prefs.show_hidden);
        setEntries(listing.entries);
        setListingElapsed(listing.elapsed_ms);
      } else if (t.kind === "tag") {
        const started = performance.now();
        const tagged = await api.listTaggedItems(t.tag);
        setEntries(tagged);
        setListingElapsed(Math.round(performance.now() - started));
      }
    } catch (e) {
      showToast(String(e), true);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [ctx, activeTab.target, prefs.show_hidden, loadOverview, showToast]);

  useEffect(() => {
    if (ctx) {
      setFilter("all");
      if (!searchAllHd) setSearchQuery("");
      loadCurrentTarget();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx?.hd_root, activeTab.id, activeTab.target, prefs.show_hidden]);

  // Recursive HD search debounced
  useEffect(() => {
    if (!searchAllHd || !searchQuery.trim() || !ctx) {
      setSearchResults(null);
      setSearchElapsed(null);
      setSearchTruncated(false);
      return;
    }
    const handle = window.setTimeout(async () => {
      try {
        const res = await api.searchFiles(ctx.hd_root, searchQuery.trim(), 250);
        setSearchResults(res.entries);
        setSearchElapsed(res.elapsed_ms);
        setSearchTruncated(res.truncated);
      } catch (e) {
        showToast(`Erro na busca: ${String(e)}`, true);
      }
    }, 180);
    return () => window.clearTimeout(handle);
  }, [searchAllHd, searchQuery, ctx, showToast]);

  // Navigation helpers
  const navigate = useCallback(
    (target: TabTarget) => {
      setSearchResults(null);
      setSearchAllHd(false);
      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== activeTabId) return t;
          const sliced = t.history.slice(0, t.historyIndex + 1);
          const nextHistory = [...sliced, target];
          return {
            ...t,
            target,
            title: getTargetTitle(target, ctx?.hd_label ?? "Início"),
            history: nextHistory,
            historyIndex: nextHistory.length - 1,
          };
        })
      );
    },
    [activeTabId, ctx?.hd_label]
  );

  const goBack = useCallback(() => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTabId || t.historyIndex <= 0) return t;
        const idx = t.historyIndex - 1;
        const target = t.history[idx];
        return {
          ...t,
          target,
          title: getTargetTitle(target, ctx?.hd_label ?? "Início"),
          historyIndex: idx,
        };
      })
    );
  }, [activeTabId, ctx?.hd_label]);

  const goForward = useCallback(() => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTabId || t.historyIndex >= t.history.length - 1)
          return t;
        const idx = t.historyIndex + 1;
        const target = t.history[idx];
        return {
          ...t,
          target,
          title: getTargetTitle(target, ctx?.hd_label ?? "Início"),
          historyIndex: idx,
        };
      })
    );
  }, [activeTabId, ctx?.hd_label]);

  const goUp = useCallback(() => {
    if (activeTab.target.kind !== "folder") return;
    const parent = getParentPath(activeTab.target.path);
    if (parent) navigate({ kind: "folder", path: parent });
    else navigate({ kind: "home" });
  }, [activeTab.target, navigate]);

  const openNewTab = useCallback(
    (target?: TabTarget) => {
      const nextTarget: TabTarget = target ?? { kind: "home" };
      const id = makeTabId();
      const tab: BrowserTab = {
        id,
        target: nextTarget,
        title: getTargetTitle(nextTarget, ctx?.hd_label ?? "Início"),
        history: [nextTarget],
        historyIndex: 0,
      };
      setTabs((prev) => [...prev, tab]);
      setActiveTabId(id);
    },
    [ctx?.hd_label]
  );

  const closeTab = useCallback(
    (id: string) => {
      setTabs((prev) => {
        if (prev.length <= 1) return prev;
        const idx = prev.findIndex((t) => t.id === id);
        const next = prev.filter((t) => t.id !== id);
        if (id === activeTabId) {
          const fallback = next[Math.min(idx, next.length - 1)];
          setActiveTabId(fallback.id);
        }
        return next;
      });
    },
    [activeTabId]
  );

  // Derived visible entries
  const isSearchOverlay = searchAllHd && searchQuery.trim().length > 0;
  const sourceEntries = isSearchOverlay ? searchResults ?? [] : entries;

  const filterCounts = useMemo<Record<FilterKey, number>>(() => {
    const counts: Record<FilterKey, number> = {
      all: sourceEntries.length,
      movie: 0,
      series: 0,
      image: 0,
      folder: 0,
      other: 0,
    };
    sourceEntries.forEach((e) => {
      if (e.is_dir) counts.folder++;
      else if (e.category === "movie" || e.category === "video") counts.movie++;
      else if (e.category === "series") counts.series++;
      else if (e.category === "image") counts.image++;
      else counts.other++;
    });
    return counts;
  }, [sourceEntries]);

  const visibleEntries = useMemo(() => {
    const q = !searchAllHd ? searchQuery.trim().toLowerCase() : "";
    const filtered = sourceEntries.filter((e) => {
      if (!matchesFilter(e, filter)) return false;
      if (q && !e.name.toLowerCase().includes(q)) return false;
      return true;
    });
    return sortEntries(filtered, sortField, sortDir, folderSizes);
  }, [sourceEntries, filter, searchQuery, searchAllHd, sortField, sortDir, folderSizes]);

  // All entries lookup for selection across home overview too
  const allKnownEntries = useMemo(() => {
    const map = new Map<string, FileEntry>();
    sourceEntries.forEach((e) => map.set(e.path, e));
    if (overview) {
      [
        ...overview.root_folders,
        ...overview.movies,
        ...overview.series,
        ...overview.images,
      ].forEach((e) => map.set(e.path, e));
    }
    return map;
  }, [sourceEntries, overview]);

  const selectedList = useMemo(() => {
    const list: FileEntry[] = [];
    selectedPaths.forEach((p) => {
      const e = allKnownEntries.get(p);
      if (e) list.push(e);
    });
    return list;
  }, [selectedPaths, allKnownEntries]);

  const primarySelected = selectedList.length > 0 ? selectedList[selectedList.length - 1] : null;
  const selectedBytes = selectedList.reduce((acc, e) => acc + (e.is_dir ? folderSizes[e.path] ?? 0 : e.size), 0);

  // Actions
  const handleSelect = useCallback((entry: FileEntry, multi: boolean) => {
    setSelectedPaths((prev) => {
      if (!multi) return new Set([entry.path]);
      const next = new Set(prev);
      if (next.has(entry.path)) next.delete(entry.path);
      else next.add(entry.path);
      return next;
    });
  }, []);

  const handleOpenEntry = useCallback(
    async (entry: FileEntry) => {
      if (entry.is_dir) {
        navigate({ kind: "folder", path: entry.path });
      } else {
        try {
          await api.openItem(entry.path);
        } catch (e) {
          showToast(String(e), true);
        }
      }
    },
    [navigate, showToast]
  );

  const handleRevealExplorer = useCallback(
    async (path: string) => {
      try {
        await api.revealInExplorer(path);
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [showToast]
  );

  const handleCalculateFolderSize = useCallback(
    async (path: string) => {
      if (calculatingSizes.has(path)) return;
      setCalculatingSizes((prev) => new Set(prev).add(path));
      try {
        const res = await api.calculateFolderSize(path);
        setFolderSizes((prev) => ({ ...prev, [path]: res.total_bytes }));
      } catch (e) {
        showToast(`Erro ao calcular tamanho: ${String(e)}`, true);
      } finally {
        setCalculatingSizes((prev) => {
          const next = new Set(prev);
          next.delete(path);
          return next;
        });
      }
    },
    [calculatingSizes, showToast]
  );

  const handleToggleTag = useCallback(
    async (path: string, tagId: string) => {
      const existing = tagsMap[path] ?? [];
      const next = existing.includes(tagId)
        ? existing.filter((t) => t !== tagId)
        : [...existing, tagId];
      try {
        const updated = await api.setItemTags(path, next);
        setCtx((prev) => (prev ? { ...prev, state: updated } : prev));
        if (activeTab.target.kind === "tag") {
          loadCurrentTarget();
        }
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [tagsMap, activeTab.target.kind, loadCurrentTarget, showToast]
  );

  const handleTogglePin = useCallback(
    async (entry: FileEntry) => {
      try {
        const updated = await api.togglePin(entry.path, entry.name);
        setCtx((prev) => (prev ? { ...prev, state: updated } : prev));
        showToast("Fixados atualizados!");
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [showToast]
  );

  const handleSavePrefs = useCallback(
    async (nextPrefs: Preferences) => {
      try {
        const updated = await api.savePreferences(nextPrefs);
        setCtx((prev) => (prev ? { ...prev, state: updated } : prev));
        setShowInspector(nextPrefs.show_inspector);
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [showToast]
  );

  const handleSelectAeroPreset = useCallback(
    (presetId: AeroPresetId) => {
      const meta = getAeroPreset(presetId);
      handleSavePrefs({
        ...prefs,
        aero_preset: presetId,
      });
      showToast(`Tonalidade Aero: ${meta.name}`);
    },
    [prefs, handleSavePrefs, showToast]
  );

  const handleClearCache = useCallback(async () => {
    try {
      const res = await api.clearThumbnailCache();
      clearThumbMemoryCache();
      showToast(
        `Cache limpo: ${res.removed_files} miniaturas (${formatBytes(res.freed_bytes)})`
      );
    } catch (e) {
      showToast(String(e), true);
    }
  }, [showToast]);

  const startRename = useCallback((entry: FileEntry) => {
    setRenamingPath(entry.path);
    setRenameDraft(entry.name);
  }, []);

  const commitRename = useCallback(async () => {
    if (!renamingPath) return;
    const oldPath = renamingPath;
    const draft = renameDraft.trim();
    setRenamingPath(null);
    if (!draft || draft === getPathBaseName(oldPath)) return;
    try {
      const newPath = await api.renameItem(oldPath, draft);
      setSelectedPaths(new Set([newPath]));
      showToast("Renomeado com sucesso!");
      loadCurrentTarget();
    } catch (e) {
      showToast(String(e), true);
    }
  }, [renamingPath, renameDraft, loadCurrentTarget, showToast]);

  const handleCreateFolder = useCallback(async () => {
    if (activeTab.target.kind !== "folder") return;
    const name = newFolderDraft.trim();
    if (!name) return;
    try {
      await api.createFolder(activeTab.target.path, name);
      setNewFolderOpen(false);
      setNewFolderDraft("");
      showToast(`Pasta "${name}" criada!`);
      loadCurrentTarget();
    } catch (e) {
      showToast(String(e), true);
    }
  }, [activeTab.target, newFolderDraft, loadCurrentTarget, showToast]);

  const handleCopy = useCallback(
    (items: FileEntry[], isMove: boolean) => {
      if (items.length === 0) return;
      setClipboard({ paths: items.map((i) => i.path), isMove });
      showToast(
        `${items.length} ${items.length === 1 ? "item" : "itens"} ${
          isMove ? "recortado(s)" : "copiado(s)"
        }`
      );
    },
    [showToast]
  );

  const handlePaste = useCallback(async () => {
    if (!clipboard || clipboard.paths.length === 0 || activeTab.target.kind !== "folder") return;
    try {
      const res = await api.copyOrMoveItems(
        clipboard.paths,
        activeTab.target.path,
        clipboard.isMove
      );
      if (clipboard.isMove) setClipboard(null);
      if (res.failed.length > 0) {
        showToast(`Concluído com erros: ${res.failed[0]}`, true);
      } else {
        showToast(
          `${res.succeeded.length} ${res.succeeded.length === 1 ? "item" : "itens"} colado(s)!`
        );
      }
      loadCurrentTarget();
      api.listDrives().then(setDrives).catch(() => {});
    } catch (e) {
      showToast(String(e), true);
    }
  }, [clipboard, activeTab.target, loadCurrentTarget, showToast]);

  const handleDelete = useCallback(
    async (items: FileEntry[]) => {
      if (items.length === 0) return;
      const msg =
        items.length === 1
          ? `Mover "${items[0].name}" para a Lixeira?`
          : `Mover ${items.length} itens para a Lixeira?`;
      if (!window.confirm(msg)) return;
      try {
        await api.deleteToTrash(items.map((i) => i.path));
        showToast("Movido para a Lixeira.");
        setSelectedPaths(new Set());
        loadCurrentTarget();
        api.listDrives().then(setDrives).catch(() => {});
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [loadCurrentTarget, showToast]
  );

  const reorderTabs = useCallback((fromId: string, toId: string) => {
    setTabs((prev) => {
      const fromIdx = prev.findIndex((t) => t.id === fromId);
      const toIdx = prev.findIndex((t) => t.id === toId);
      if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }, []);

  const handleReorderNav = useCallback(
    async (nextOrder: string[]) => {
      const nextPrefs: Preferences = { ...prefs, nav_order: nextOrder };
      setCtx((prev) =>
        prev ? { ...prev, state: { ...prev.state, preferences: nextPrefs } } : prev
      );
      try {
        const updated = await api.savePreferences(nextPrefs);
        setCtx((prev) => (prev ? { ...prev, state: updated } : prev));
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [prefs, showToast]
  );

  const handleReorderPinned = useCallback(
    async (nextPinned: import("./types").PinnedItem[]) => {
      setCtx((prev) =>
        prev ? { ...prev, state: { ...prev.state, pinned: nextPinned } } : prev
      );
      try {
        const updated = await api.reorderPinned(nextPinned);
        setCtx((prev) => (prev ? { ...prev, state: updated } : prev));
      } catch (e) {
        showToast(String(e), true);
      }
    },
    [showToast]
  );

  const handleToggleBigPicture = useCallback(
    async (forceNext?: boolean) => {
      const next = forceNext !== undefined ? forceNext : !bigPicture;
      setBigPicture(next);
      if (next && activeTab.target.kind !== "cinema") {
        navigate({ kind: "cinema" });
      }
      try {
        await getCurrentWindow().setFullscreen(next);
      } catch {
        // fallback silencioso caso fullscreen não seja suportado
      }
    },
    [bigPicture, activeTab.target.kind, navigate]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if (e.key === "F11") {
        e.preventDefault();
        handleToggleBigPicture();
        return;
      }

      if (!bigPicture && e.ctrlKey && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setSidebarOpen((prev) => {
          const next = !prev;
          writeStoredPanelFlag("rustyhd.show_sidebar", next);
          api.savePreferences({ ...prefs, show_sidebar: next }).then((updated) => {
            setCtx((c) => (c ? { ...c, state: updated } : c));
          }).catch(() => {});
          return next;
        });
        return;
      }

      if (
        !bigPicture &&
        ((e.ctrlKey && e.key.toLowerCase() === "i") ||
          (e.altKey && e.key.toLowerCase() === "p"))
      ) {
        if (activeTab.target.kind !== "cinema") {
          e.preventDefault();
          setShowInspector((prev) => {
            const next = !prev;
            writeStoredPanelFlag("rustyhd.show_inspector", next);
            api.savePreferences({ ...prefs, show_inspector: next }).then((updated) => {
              setCtx((c) => (c ? { ...c, state: updated } : c));
            }).catch(() => {});
            return next;
          });
        }
        return;
      }

      if (e.ctrlKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }
      if (e.ctrlKey && e.key.toLowerCase() === "t") {
        e.preventDefault();
        openNewTab(activeTab.target);
        return;
      }
      if (e.ctrlKey && e.key.toLowerCase() === "w" && tabs.length > 1) {
        e.preventDefault();
        closeTab(activeTabId);
        return;
      }
      if (e.ctrlKey && e.key === "1") {
        e.preventDefault();
        setViewMode("catalog");
        return;
      }
      if (e.ctrlKey && e.key === "2") {
        e.preventDefault();
        setViewMode("grid");
        return;
      }
      if (e.ctrlKey && e.key === "3") {
        e.preventDefault();
        setViewMode("list");
        return;
      }
      if (e.key === "F5") {
        e.preventDefault();
        loadCurrentTarget();
        api.listDrives().then(setDrives).catch(() => {});
        return;
      }
      if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        goBack();
        return;
      }
      if (e.altKey && e.key === "ArrowRight") {
        e.preventDefault();
        goForward();
        return;
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "m" && isPs2) {
        e.preventDefault();
        setPs2Mc3dOpen((v) => !v);
        return;
      }

      if (e.altKey && e.key === "ArrowUp") {
        e.preventDefault();
        goUp();
        return;
      }

      if (inInput || quickLookEntry || settingsOpen || newFolderOpen) return;

      if (e.key === " " && primarySelected) {
        e.preventDefault();
        setQuickLookEntry(primarySelected);
      } else if (e.key === "Enter" && primarySelected) {
        e.preventDefault();
        handleOpenEntry(primarySelected);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        goUp();
      } else if (e.key === "F2" && primarySelected && activeTab.target.kind === "folder") {
        e.preventDefault();
        startRename(primarySelected);
      } else if (e.key === "Delete" && selectedList.length > 0) {
        e.preventDefault();
        handleDelete(selectedList);
      } else if (e.ctrlKey && e.key.toLowerCase() === "c" && selectedList.length > 0) {
        e.preventDefault();
        handleCopy(selectedList, false);
      } else if (e.ctrlKey && e.key.toLowerCase() === "x" && selectedList.length > 0) {
        e.preventDefault();
        handleCopy(selectedList, true);
      } else if (e.ctrlKey && e.key.toLowerCase() === "v" && clipboard) {
        e.preventDefault();
        handlePaste();
      } else if (e.key === "Escape") {
        if (ps2Mc3dOpen) {
          setPs2Mc3dOpen(false);
          return;
        }
        if (bigPicture) {
          handleToggleBigPicture(false);
        }
        setSelectedPaths(new Set());
        setContextMenu(null);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    activeTab.target,
    activeTabId,
    tabs.length,
    openNewTab,
    closeTab,
    loadCurrentTarget,
    goBack,
    goForward,
    goUp,
    quickLookEntry,
    settingsOpen,
    newFolderOpen,
    primarySelected,
    selectedList,
    handleOpenEntry,
    startRename,
    handleDelete,
    handleCopy,
    clipboard,
    handlePaste,
    bigPicture,
    handleToggleBigPicture,
    isPs2,
    ps2Mc3dOpen,
    prefs,
  ]);

  const handleToggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => {
      const next = !prev;
      writeStoredPanelFlag("rustyhd.show_sidebar", next);
      api
        .savePreferences({ ...prefs, show_sidebar: next })
        .then((updated) => {
          setCtx((c) => (c ? { ...c, state: updated } : c));
        })
        .catch(() => {});
      return next;
    });
  }, [prefs]);

  const handleToggleInspector = useCallback(() => {
    setShowInspector((prev) => {
      const next = !prev;
      writeStoredPanelFlag("rustyhd.show_inspector", next);
      api
        .savePreferences({ ...prefs, show_inspector: next })
        .then((updated) => {
          setCtx((c) => (c ? { ...c, state: updated } : c));
        })
        .catch(() => {});
      return next;
    });
  }, [prefs]);

  // QuickLook prev/next navigation
  const qlList = activeTab.target.kind === "home" && !isSearchOverlay
    ? [...(overview?.movies ?? []), ...(overview?.series ?? []), ...(overview?.images ?? [])]
    : visibleEntries;
  const qlIndex = quickLookEntry
    ? qlList.findIndex((e) => e.path === quickLookEntry.path)
    : -1;

  const isFolderMode = activeTab.target.kind === "folder" && !isSearchOverlay;

  const rootStyle = useMemo(
    () =>
      computeThemeCssVars(
        prefs.theme_id ?? "normal",
        prefs.custom_colors,
        prefs.glass_opacity ?? 0.82,
        prefs.font_family ?? "geist",
        aeroPreset
      ),
    [prefs.theme_id, prefs.custom_colors, prefs.glass_opacity, prefs.font_family, aeroPreset]
  );

  return (
    <div
      className={`app-shell ${isMaximized || bigPicture ? "maximized" : ""} ${bigPicture ? "big-picture-shell" : ""}`}
      data-style-kind={resolvedTheme.styleKind}
      data-theme-mode={resolvedTheme.isLight ? "light" : "dark"}
      data-aero-theme={isAero ? aeroPreset : undefined}
      data-ps2-crt={isPs2 && ps2Crt ? "true" : undefined}
      style={rootStyle}
      onClick={() => setContextMenu(null)}
    >
      {isAero && <AeroBackdrop enabled={prefs.aero_effects ?? true} />}

      {!bigPicture && (
        <TitleBar
          tabs={tabs}
          activeTabId={activeTabId}
          isMaximized={isMaximized}
          isPs2={isPs2}
          isAero={isAero}
          aeroPreset={aeroPreset}
          onSelectAeroPreset={handleSelectAeroPreset}
          ps2Crt={ps2Crt}
          onTogglePs2Crt={() => setPs2Crt((v) => !v)}
          onReplayPs2Boot={() => setPs2Booting(true)}
          onOpenPs2MemoryCard3d={() => setPs2Mc3dOpen(true)}
          onSelectTab={setActiveTabId}
          onCloseTab={closeTab}
          onNewTab={() => openNewTab(activeTab.target)}
          onReorderTabs={reorderTabs}
          onOpenThemes={() => setSettingsOpen(true)}
        />
      )}

      {!bigPicture && (
        <NavBar
          target={activeTab.target}
          canBack={activeTab.historyIndex > 0}
          canForward={activeTab.historyIndex < activeTab.history.length - 1}
          canUp={activeTab.target.kind === "folder" && getParentPath(activeTab.target.path) !== null}
          searchQuery={searchQuery}
          searchAllHd={searchAllHd}
          searchInputRef={searchInputRef}
          sidebarOpen={sidebarOpen}
          inspectorOpen={showInspector}
          inspectorAvailable={activeTab.target.kind !== "cinema"}
          isPs2={isPs2}
          isAero={isAero}
          onBack={goBack}
          onForward={goForward}
          onUp={goUp}
          onRefresh={() => {
            loadCurrentTarget();
            api.listDrives().then(setDrives).catch(() => {});
          }}
          onNavigateHome={() => navigate({ kind: "home" })}
          onNavigatePath={(path) => navigate({ kind: "folder", path })}
          onSearchChange={setSearchQuery}
          onToggleSearchScope={() => setSearchAllHd((v) => !v)}
          onToggleSidebar={handleToggleSidebar}
          onToggleInspector={handleToggleInspector}
        />
      )}

      <div className="workspace">
        {!bigPicture && (
          <div
            className={`side-panel-slot left ${sidebarOpen ? "open" : "collapsed"}`}
            aria-hidden={!sidebarOpen}
          >
            <Sidebar
              target={activeTab.target}
              pinned={pinned}
              navOrder={prefs.nav_order ?? ["home", "cinema"]}
              drives={drives}
              tagsMap={tagsMap}
              isPs2={isPs2}
              isAero={isAero}
              onNavigateHome={() => navigate({ kind: "home" })}
              onNavigateCinema={() => navigate({ kind: "cinema" })}
              onNavigatePath={(path) => navigate({ kind: "folder", path })}
              onNavigateTag={(tag) => navigate({ kind: "tag", tag })}
              onReorderNav={handleReorderNav}
              onReorderPinned={handleReorderPinned}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          </div>
        )}

        <main className="main-pane">
          {!bigPicture &&
            activeTab.target.kind !== "home" &&
            activeTab.target.kind !== "cinema" && (
              <Toolbar
              isFolderMode={isFolderMode}
              selectionCount={selectedList.length}
              clipboard={clipboard}
              filter={filter}
              filterCounts={filterCounts}
              sortField={sortField}
              sortDir={sortDir}
              viewMode={viewMode}
              showInspector={showInspector}
              onNewFolder={() => {
                setNewFolderDraft("");
                setNewFolderOpen(true);
              }}
              onCut={() => handleCopy(selectedList, true)}
              onCopy={() => handleCopy(selectedList, false)}
              onPaste={handlePaste}
              onRename={() => {
                if (primarySelected) startRename(primarySelected);
              }}
              onDelete={() => handleDelete(selectedList)}
              onRevealExplorer={() => {
                if (primarySelected) handleRevealExplorer(primarySelected.path);
              }}
              onFilterChange={setFilter}
              onSortFieldChange={setSortField}
              onToggleSortDir={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
              onViewModeChange={setViewMode}
              onToggleInspector={handleToggleInspector}
            />
          )}

          <div
            className={`content-scroll ${activeTab.target.kind === "cinema" && !isSearchOverlay ? "cinema-scroll" : ""}`}
            data-ps2-screen={
              activeTab.target.kind === "home" && !isSearchOverlay
                ? "home"
                : activeTab.target.kind === "cinema" && !isSearchOverlay
                  ? "cinema"
                  : activeTab.target.kind === "tag"
                    ? "tag"
                    : "browser"
            }
            onClick={() => setSelectedPaths(new Set())}
          >
            {isPs2 && activeTab.target.kind === "folder" && !isSearchOverlay && (
              <div className="ps2-browser-header">
                <div className="ps2-browser-header__left">
                  <span className="ps2-browser-header__kicker">Navegador</span>
                  <span className="ps2-browser-header__title">
                    {getPathBaseName(activeTab.target.path)}
                  </span>
                </div>
                <span className="ps2-browser-header__right">
                  {visibleEntries.length}{" "}
                  {visibleEntries.length === 1 ? "item" : "itens"} ·{" "}
                  {activeTab.target.path}
                </span>
              </div>
            )}

            {activeTab.target.kind === "cinema" && !isSearchOverlay && ctx ? (
              <CinemaView
                hdRoot={ctx.hd_root}
                searchQuery={searchQuery}
                bigPicture={bigPicture}
                isPs2={isPs2}
                surpriseTrigger={surpriseTrigger}
                onToggleBigPicture={handleToggleBigPicture}
                onPlayFile={async ({ entry, itemKey, title, mediaType, season, episode }) => {
                  try {
                    await api.openItem(entry.path);
                    await api.recordWatchEvent({
                      path: entry.path,
                      itemKey,
                      title,
                      mediaType,
                      season: season ?? null,
                      episode: episode ?? null,
                      watched: true,
                    });
                  } catch (e) {
                    showToast(String(e), true);
                  }
                }}
                onRevealExplorer={handleRevealExplorer}
                onToast={showToast}
              />
            ) : activeTab.target.kind === "home" && !isSearchOverlay ? (
              isPs2 ? (
                <Ps2HomeView
                  overview={overview}
                  loading={overviewLoading}
                  selectedPaths={selectedPaths}
                  tagsMap={tagsMap}
                  onSelect={handleSelect}
                  onOpenEntry={handleOpenEntry}
                  onNavigateCinema={() => navigate({ kind: "cinema" })}
                  onEnterBigPicture={() => handleToggleBigPicture(true)}
                  onSurpriseMe={() => {
                    navigate({ kind: "cinema" });
                    setSurpriseTrigger((n) => n + 1);
                  }}
                  onOpenSettings={() => setSettingsOpen(true)}
                  onOpenMemoryCard3d={() => setPs2Mc3dOpen(true)}
                  onNavigatePath={(path) => navigate({ kind: "folder", path })}
                  onContextMenu={(e, entry) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedPaths(new Set([entry.path]));
                    setContextMenu({ x: e.clientX, y: e.clientY, entry });
                  }}
                  onQuickLook={(entry) => setQuickLookEntry(entry)}
                />
              ) : (
                <HomeOverview
                  overview={overview}
                  loading={overviewLoading}
                  isAero={isAero}
                  selectedPaths={selectedPaths}
                  tagsMap={tagsMap}
                  onSelect={handleSelect}
                  onOpenEntry={handleOpenEntry}
                  onNavigateCinema={() => navigate({ kind: "cinema" })}
                  onEnterBigPicture={() => handleToggleBigPicture(true)}
                  onSurpriseMe={() => {
                    navigate({ kind: "cinema" });
                    setSurpriseTrigger((n) => n + 1);
                  }}
                  onNavigatePath={(path) => navigate({ kind: "folder", path })}
                  onContextMenu={(e, entry) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedPaths(new Set([entry.path]));
                    setContextMenu({ x: e.clientX, y: e.clientY, entry });
                  }}
                  onQuickLook={(entry) => setQuickLookEntry(entry)}
                />
              )
            ) : loading ? (
              <div className="empty-state">
                {isPs2 ? (
                  <>
                    <Ps2Rods size={64} loading />
                    <div className="ps2-loading-text">Lendo Memory Card...</div>
                  </>
                ) : (
                  <>
                    <FolderOpen size={32} color="var(--accent)" />
                    <div>Lendo arquivos...</div>
                  </>
                )}
              </div>
            ) : visibleEntries.length === 0 ? (
              <div className="empty-state">
                <Search size={30} />
                <div>
                  {isSearchOverlay
                    ? `Nenhum resultado no HD para "${searchQuery}".`
                    : "Nenhum item encontrado nesta pasta ou filtro."}
                </div>
              </div>
            ) : viewMode === "list" ? (
              <FileListView
                entries={visibleEntries}
                isAero={isAero}
                selectedPaths={selectedPaths}
                tagsMap={tagsMap}
                folderSizes={folderSizes}
                calculatingPaths={calculatingSizes}
                sortField={sortField}
                sortDir={sortDir}
                renamingPath={renamingPath}
                renameDraft={renameDraft}
                onRenameDraftChange={setRenameDraft}
                onCommitRename={commitRename}
                onCancelRename={() => setRenamingPath(null)}
                onSortClick={(f) => {
                  if (sortField === f) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
                  else {
                    setSortField(f);
                    setSortDir("asc");
                  }
                }}
                onSelect={handleSelect}
                onOpenEntry={handleOpenEntry}
                onContextMenu={(e, entry) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSelectedPaths(new Set([entry.path]));
                  setContextMenu({ x: e.clientX, y: e.clientY, entry });
                }}
                onCalculateFolderSize={handleCalculateFolderSize}
              />
            ) : (
              <FileGridView
                entries={visibleEntries}
                catalog={viewMode === "catalog"}
                isPs2={isPs2}
                isAero={isAero}
                selectedPaths={selectedPaths}
                tagsMap={tagsMap}
                renamingPath={renamingPath}
                renameDraft={renameDraft}
                onRenameDraftChange={setRenameDraft}
                onCommitRename={commitRename}
                onCancelRename={() => setRenamingPath(null)}
                onSelect={handleSelect}
                onOpenEntry={handleOpenEntry}
                onContextMenu={(e, entry) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSelectedPaths(new Set([entry.path]));
                  setContextMenu({ x: e.clientX, y: e.clientY, entry });
                }}
                onQuickLook={(entry) => setQuickLookEntry(entry)}
              />
            )}
          </div>
        </main>

        {!bigPicture && (
          <div
            className={`side-panel-slot right ${showInspector && activeTab.target.kind !== "cinema" ? "open" : "collapsed"}`}
            aria-hidden={!(showInspector && activeTab.target.kind !== "cinema")}
          >
            <InspectorPane
              entry={primarySelected}
              isPs2={isPs2}
              isAero={isAero}
              tags={primarySelected ? tagsMap[primarySelected.path] ?? [] : []}
              folderSize={primarySelected ? folderSizes[primarySelected.path] : undefined}
              calculatingSize={
                primarySelected ? calculatingSizes.has(primarySelected.path) : false
              }
              onToggleTag={handleToggleTag}
              onOpen={handleOpenEntry}
              onQuickLook={(entry) => setQuickLookEntry(entry)}
              onRevealExplorer={handleRevealExplorer}
              onCalculateFolderSize={handleCalculateFolderSize}
              onToast={(m) => showToast(m)}
            />
          </div>
        )}
      </div>

      {!bigPicture && (
        <StatusBar
          isPs2={isPs2}
          isAero={isAero}
          currentDrive={currentDrive}
          canBack={activeTab.historyIndex > 0}
          hasSelection={Boolean(primarySelected)}
          onBack={goBack}
          onOpenSelected={() => primarySelected && handleOpenEntry(primarySelected)}
          onQuickLookSelected={() => primarySelected && setQuickLookEntry(primarySelected)}
          onOpenSettings={() => setSettingsOpen(true)}
          itemCount={
            activeTab.target.kind === "home" && !isSearchOverlay
              ? overview?.counts.total ?? 0
              : visibleEntries.length
          }
          selectedCount={selectedList.length}
          selectedBytes={selectedBytes}
          elapsedMs={isSearchOverlay ? searchElapsed : listingElapsed}
          statusNote={
            isSearchOverlay
              ? `Busca no HD${searchTruncated ? " (primeiros 250)" : ""}`
              : clipboard
                ? `${clipboard.paths.length} na área de transferência`
                : null
          }
        />
      )}

      {quickLookEntry && (
        <QuickLookModal
          entry={quickLookEntry}
          hasPrev={qlIndex > 0}
          hasNext={qlIndex >= 0 && qlIndex < qlList.length - 1}
          onPrev={() => qlIndex > 0 && setQuickLookEntry(qlList[qlIndex - 1])}
          onNext={() =>
            qlIndex >= 0 &&
            qlIndex < qlList.length - 1 &&
            setQuickLookEntry(qlList[qlIndex + 1])
          }
          onClose={() => setQuickLookEntry(null)}
          onOpen={handleOpenEntry}
          onRevealExplorer={handleRevealExplorer}
        />
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          entry={contextMenu.entry}
          isPinned={pinned.some(
            (p) => normalizePathKey(p.path) === normalizePathKey(contextMenu.entry.path)
          )}
          tags={tagsMap[contextMenu.entry.path] ?? []}
          onClose={() => setContextMenu(null)}
          onOpen={handleOpenEntry}
          onQuickLook={(e) => setQuickLookEntry(e)}
          onOpenInNewTab={(p) => openNewTab({ kind: "folder", path: p })}
          onTogglePin={handleTogglePin}
          onRename={startRename}
          onCopy={(e) => handleCopy([e], false)}
          onCut={(e) => handleCopy([e], true)}
          onCopyPath={(p) => {
            navigator.clipboard?.writeText(p).catch(() => {});
            showToast("Caminho copiado!");
          }}
          onRevealExplorer={handleRevealExplorer}
          onCalculateFolderSize={handleCalculateFolderSize}
          onToggleTag={handleToggleTag}
          onDelete={(e) => handleDelete([e])}
        />
      )}

      {settingsOpen && ctx && (
        <SettingsModal
          preferences={prefs}
          dataDir={ctx.data_dir}
          ffmpegAvailable={ctx.ffmpeg_available}
          ffprobeAvailable={ctx.ffprobe_available}
          onChange={handleSavePrefs}
          onClearCache={handleClearCache}
          onReplayPs2Intro={() => {
            setSettingsOpen(false);
            setPs2Booting(true);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {newFolderOpen && (
        <div className="modal-backdrop" onClick={() => setNewFolderOpen(false)}>
          <div className="modal-card small" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong style={{ fontSize: 14 }}>Nova pasta</strong>
              <button className="icon-btn" onClick={() => setNewFolderOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <input
                className="text-input"
                autoFocus
                placeholder="Nome da nova pasta"
                value={newFolderDraft}
                onChange={(e) => setNewFolderDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleCreateFolder();
                  if (e.key === "Escape") setNewFolderOpen(false);
                }}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button className="pill-btn" onClick={() => setNewFolderOpen(false)}>
                  Cancelar
                </button>
                <button
                  className="pill-btn active"
                  disabled={!newFolderDraft.trim()}
                  onClick={handleCreateFolder}
                >
                  Criar pasta
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.error ? "error" : ""}`}>{toast.msg}</div>
      )}

      {isPs2 && ps2Booting && (
        <Ps2IntroOverlay
          hdLabel={ctx?.hd_label ?? "RustyHD"}
          hdRoot={ctx?.hd_root ?? "H:\\"}
          overview={overview}
          onDone={() => setPs2Booting(false)}
        />
      )}

      {isPs2 && ps2Mc3dOpen && (
        <React.Suspense fallback={null}>
          <Ps2MemoryCard3DEasterEgg
            hdLabel={ctx?.hd_label ?? "RustyHD"}
            capacityGb={
              overview?.drive && overview.drive.total_bytes > 0
                ? String(Math.round(overview.drive.total_bytes / 1_000_000_000))
                : "500"
            }
            onClose={() => setPs2Mc3dOpen(false)}
          />
        </React.Suspense>
      )}
    </div>
  );
}
