use crate::media_meta::{
    clean_movie_query, clean_series_name, detect_movie_collection, fetch_and_cache_metadata,
    parse_season_episode, search_imdb_raw, strip_diacritics, translate_cached_metadata,
    PTBR_LANG_TAG,
};
use crate::models::{
    AppContext, CategoryCounts, CinemaCollection, CinemaLibrary, CinemaMovie, CinemaSeries,
    ClearCacheResult, CopyMoveResult, DirListing, DriveInfo, FileEntry, FolderSizeResult,
    HashResult, HdOverview, ImdbCandidate, ItemDetails, LocalEpisode, MediaMetadata,
    PersistedState, PinnedItem, Preferences, SearchResult, TextPreviewResult, WatchHistoryEntry,
};
use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};
use crate::state::AppRuntimeState;
use crate::thumbs::{generate_thumbnail_sync, is_image_ext, is_video_ext, probe_video_sync};
use md5::Md5;
use sha2::{Digest, Sha256};
use std::fs::{self, File};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::{Instant, SystemTime, UNIX_EPOCH};
use sysinfo::Disks;
use tauri::State;
use walkdir::WalkDir;

const IGNORED_DIRS: &[&str] = &[
    "$recycle.bin",
    "system volume information",
    "node_modules",
    ".git",
    ".rustyhd-data",
    "target",
    "dist",
    "__pycache__",
];

fn sys_time_to_ms(t: Result<SystemTime, std::io::Error>) -> u64 {
    t.ok()
        .and_then(|st| st.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn is_ignored_dir_name(name: &str) -> bool {
    let lower = name.to_ascii_lowercase();
    IGNORED_DIRS.iter().any(|&ignored| ignored == lower)
}

fn is_episode_name(name: &str) -> bool {
    let bytes = name.as_bytes();
    if bytes.len() < 6 {
        return false;
    }
    for i in 0..bytes.len().saturating_sub(5) {
        if (bytes[i] == b's' || bytes[i] == b'S')
            && bytes[i + 1].is_ascii_digit()
            && bytes[i + 2].is_ascii_digit()
            && (bytes[i + 3] == b'e' || bytes[i + 3] == b'E')
            && bytes[i + 4].is_ascii_digit()
            && bytes[i + 5].is_ascii_digit()
        {
            return true;
        }
    }
    false
}

/// Extrai título limpo e ano de nomes como:
/// - "007 - Quantum of Solace (2008).mkv" -> ("007 - Quantum of Solace", Some("2008"))
/// - "Zodiac (2007) - Director's Cut.mkv" -> ("Zodiac - Director's Cut", Some("2007"))
/// - "The Sopranos - S01E01.mp4" -> ("The Sopranos - S01E01", None)
pub fn parse_title_and_year(name: &str, is_dir: bool) -> (Option<String>, Option<String>) {
    let stem = if is_dir {
        name.to_string()
    } else {
        Path::new(name)
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or(name)
            .to_string()
    };

    // Procura padrão (YYYY) onde YYYY está entre 1900 e 2099
    let chars: Vec<char> = stem.chars().collect();
    let mut found_year: Option<(usize, usize, String)> = None;
    let mut i = 0;
    while i + 5 < chars.len() {
        if chars[i] == '('
            && chars[i + 1].is_ascii_digit()
            && chars[i + 2].is_ascii_digit()
            && chars[i + 3].is_ascii_digit()
            && chars[i + 4].is_ascii_digit()
            && chars[i + 5] == ')'
        {
            let year_str: String = chars[i + 1..i + 5].iter().collect();
            if let Ok(y) = year_str.parse::<u32>() {
                if (1900..=2099).contains(&y) {
                    found_year = Some((i, i + 6, year_str));
                    break;
                }
            }
        }
        i += 1;
    }

    if let Some((start, end, year)) = found_year {
        let before: String = chars[..start].iter().collect();
        let after: String = chars[end..].iter().collect();
        let combined = format!("{} {}", before.trim(), after.trim())
            .trim()
            .replace("  ", " ");
        let clean = if combined.is_empty() {
            stem
        } else {
            combined
        };
        (Some(clean), Some(year))
    } else {
        (Some(stem), None)
    }
}

pub fn classify_entry(path: &Path, name: &str, is_dir: bool, ext: &str) -> String {
    if is_dir {
        return "folder".to_string();
    }
    let path_lower = path.to_string_lossy().to_ascii_lowercase();
    if is_video_ext(ext) {
        if path_lower.contains("\\series\\")
            || path_lower.contains("\\séries\\")
            || is_episode_name(name)
        {
            return "series".to_string();
        }
        if path_lower.contains("\\filmes\\") || path_lower.contains("\\movies\\") {
            return "movie".to_string();
        }
        return "video".to_string();
    }
    if is_image_ext(ext) {
        return "image".to_string();
    }
    if matches!(ext, "mp3" | "flac" | "wav" | "aac" | "ogg" | "m4a" | "opus") {
        return "audio".to_string();
    }
    if matches!(ext, "zip" | "rar" | "7z" | "tar" | "gz" | "xz" | "iso") {
        return "archive".to_string();
    }
    if matches!(
        ext,
        "rs" | "ts"
            | "tsx"
            | "js"
            | "jsx"
            | "py"
            | "json"
            | "toml"
            | "yaml"
            | "yml"
            | "html"
            | "css"
            | "bat"
            | "ps1"
            | "sh"
            | "inf"
            | "ini"
            | "cfg"
            | "xml"
            | "sql"
    ) {
        return "code".to_string();
    }
    if matches!(
        ext,
        "pdf" | "doc" | "docx" | "txt" | "md" | "srt" | "ass" | "vtt" | "csv" | "xls" | "xlsx" | "ppt" | "pptx"
    ) {
        return "document".to_string();
    }
    "other".to_string()
}

fn build_file_entry(path: &Path, count_children: bool) -> Option<FileEntry> {
    let meta = fs::metadata(path).ok()?;
    let is_dir = meta.is_dir();
    let name = path
        .file_name()
        .and_then(|n| n.to_str())
        .map(|s| s.to_string())
        .unwrap_or_else(|| path.to_string_lossy().to_string());

    let mut is_hidden = name.starts_with('$');
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::fs::MetadataExt;
        let attrs = meta.file_attributes();
        const FILE_ATTRIBUTE_HIDDEN: u32 = 0x2;
        const FILE_ATTRIBUTE_SYSTEM: u32 = 0x4;
        if (attrs & FILE_ATTRIBUTE_HIDDEN != 0) || (attrs & FILE_ATTRIBUTE_SYSTEM != 0) {
            is_hidden = true;
        }
    }

    let extension = if is_dir {
        String::new()
    } else {
        path.extension()
            .and_then(|e| e.to_str())
            .map(|s| s.to_ascii_lowercase())
            .unwrap_or_default()
    };

    let category = classify_entry(path, &name, is_dir, &extension);
    let (parsed_title, parsed_year) = if matches!(category.as_str(), "movie" | "series" | "video") {
        parse_title_and_year(&name, is_dir)
    } else {
        (None, None)
    };

    let child_count = if is_dir && count_children && !is_ignored_dir_name(&name) {
        fs::read_dir(path)
            .ok()
            .map(|rd| rd.take(500).filter_map(|e| e.ok()).count() as u32)
    } else {
        None
    };

    Some(FileEntry {
        name,
        path: path.to_string_lossy().to_string(),
        is_dir,
        size: if is_dir { 0 } else { meta.len() },
        modified_ms: sys_time_to_ms(meta.modified()),
        created_ms: sys_time_to_ms(meta.created()),
        extension,
        category,
        parsed_title,
        parsed_year,
        is_hidden,
        child_count,
    })
}

fn list_drives_sync(current_hd_root: &Path) -> Vec<DriveInfo> {
    let target = current_hd_root
        .to_string_lossy()
        .to_ascii_lowercase()
        .trim_end_matches('\\')
        .to_string();

    let disks = Disks::new_with_refreshed_list();
    let mut result: Vec<DriveInfo> = disks
        .list()
        .iter()
        .map(|d| {
            let mp = d.mount_point().to_string_lossy().to_string();
            let mp_norm = mp.to_ascii_lowercase().trim_end_matches('\\').to_string();
            let total = d.total_space();
            let avail = d.available_space();
            let used = total.saturating_sub(avail);
            let name = d.name().to_string_lossy().trim().to_string();
            let letter = mp.chars().next().unwrap_or('?');
            let display_name = if name.is_empty() {
                format!("Disco Local ({letter}:)")
            } else {
                name
            };
            DriveInfo {
                name: display_name,
                mount_point: mp,
                file_system: d.file_system().to_string_lossy().to_string(),
                total_bytes: total,
                available_bytes: avail,
                used_bytes: used,
                is_removable: d.is_removable(),
                is_current_hd: mp_norm == target,
            }
        })
        .collect();

    result.sort_by(|a, b| {
        b.is_current_hd
            .cmp(&a.is_current_hd)
            .then_with(|| a.mount_point.cmp(&b.mount_point))
    });
    result
}

pub fn unique_dest_path(dest_dir: &Path, file_name: &str) -> PathBuf {
    let candidate = dest_dir.join(file_name);
    if !candidate.exists() {
        return candidate;
    }

    let path = Path::new(file_name);
    let stem = path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or(file_name);
    let ext = path.extension().and_then(|e| e.to_str());

    for n in 1..10_000 {
        let new_name = match ext {
            Some(e) if !e.is_empty() => format!("{stem} ({n}).{e}"),
            _ => format!("{stem} ({n})"),
        };
        let next = dest_dir.join(new_name);
        if !next.exists() {
            return next;
        }
    }
    candidate
}

fn copy_dir_recursive(src: &Path, dst: &Path) -> std::io::Result<()> {
    fs::create_dir_all(dst)?;
    for entry in fs::read_dir(src)? {
        let entry = entry?;
        let ty = entry.file_type()?;
        let dst_path = dst.join(entry.file_name());
        if ty.is_dir() {
            copy_dir_recursive(&entry.path(), &dst_path)?;
        } else {
            fs::copy(entry.path(), dst_path)?;
        }
    }
    Ok(())
}

#[tauri::command]
pub fn get_app_context(state: State<'_, AppRuntimeState>) -> Result<AppContext, String> {
    let persisted = state.persisted.lock().map_err(|e| e.to_string())?.clone();
    Ok(AppContext {
        hd_root: state.hd_root.to_string_lossy().to_string(),
        hd_label: state.hd_label.clone(),
        data_dir: state.data_dir.to_string_lossy().to_string(),
        ffmpeg_available: state.ffmpeg_available,
        ffprobe_available: state.ffprobe_available,
        state: persisted,
    })
}

#[tauri::command]
pub async fn list_drives(state: State<'_, AppRuntimeState>) -> Result<Vec<DriveInfo>, String> {
    let root = state.hd_root.clone();
    tokio::task::spawn_blocking(move || list_drives_sync(&root))
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn list_directory(path: String, show_hidden: bool) -> Result<DirListing, String> {
    tokio::task::spawn_blocking(move || {
        let started = Instant::now();
        let target = PathBuf::from(&path);
        if !target.exists() {
            return Err(format!("Caminho não encontrado: {path}"));
        }
        let read_dir = fs::read_dir(&target).map_err(|e| format!("Erro ao abrir pasta: {e}"))?;

        let mut entries = Vec::new();
        let mut total_size: u64 = 0;

        for item in read_dir.flatten() {
            let p = item.path();
            if let Some(entry) = build_file_entry(&p, true) {
                if !show_hidden && entry.is_hidden {
                    continue;
                }
                total_size = total_size.saturating_add(entry.size);
                entries.push(entry);
            }
        }

        // Pastas primeiro, depois ordenação natural case-insensitive
        entries.sort_by(|a, b| {
            b.is_dir
                .cmp(&a.is_dir)
                .then_with(|| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()))
        });

        Ok(DirListing {
            path,
            entries,
            elapsed_ms: started.elapsed().as_millis() as u64,
            total_size,
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn get_hd_overview(
    state: State<'_, AppRuntimeState>,
    root: Option<String>,
) -> Result<HdOverview, String> {
    let hd_root = root
        .map(PathBuf::from)
        .unwrap_or_else(|| state.hd_root.clone());
    let hd_label = state.hd_label.clone();

    tokio::task::spawn_blocking(move || {
        let started = Instant::now();
        let drives = list_drives_sync(&hd_root);
        let drive = drives
            .iter()
            .find(|d| {
                d.mount_point.to_ascii_lowercase().trim_end_matches('\\')
                    == hd_root
                        .to_string_lossy()
                        .to_ascii_lowercase()
                        .trim_end_matches('\\')
            })
            .cloned();

        let mut root_folders = Vec::new();
        let mut root_images = Vec::new();

        if let Ok(rd) = fs::read_dir(&hd_root) {
            for item in rd.flatten() {
                let p = item.path();
                if let Some(entry) = build_file_entry(&p, true) {
                    if entry.is_hidden || is_ignored_dir_name(&entry.name) {
                        continue;
                    }
                    if entry.is_dir {
                        root_folders.push(entry);
                    } else if entry.category == "image" {
                        root_images.push(entry);
                    }
                }
            }
        }
        root_folders.sort_by(|a, b| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()));

        let mut counts = CategoryCounts::default();
        let mut movies = Vec::new();
        let mut series = Vec::new();
        let mut images = root_images;

        // Varre o HD ignorando pastas pesadas/internas
        let walker = WalkDir::new(&hd_root).max_depth(4).into_iter();
        for entry_res in walker.filter_entry(|e| {
            if e.depth() == 0 {
                return true;
            }
            if e.file_type().is_dir() {
                let name = e.file_name().to_string_lossy();
                if is_ignored_dir_name(&name) {
                    return false;
                }
            }
            true
        }) {
            let Ok(de) = entry_res else { continue };
            if de.depth() == 0 {
                continue;
            }
            let p = de.path();
            let Some(fe) = build_file_entry(p, false) else {
                continue;
            };
            if fe.is_hidden {
                continue;
            }
            counts.total += 1;
            match fe.category.as_str() {
                "folder" => counts.folders += 1,
                "movie" => {
                    counts.movies += 1;
                    movies.push(fe);
                }
                "series" => {
                    counts.series += 1;
                    series.push(fe);
                }
                "video" => counts.videos += 1,
                "image" => {
                    counts.images += 1;
                    if !images.iter().any(|x| x.path == fe.path) {
                        images.push(fe);
                    }
                }
                "audio" => counts.audio += 1,
                "archive" => counts.archives += 1,
                "document" => counts.documents += 1,
                "code" => counts.code += 1,
                _ => counts.other += 1,
            }
        }

        movies.sort_by(|a, b| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()));
        series.sort_by(|a, b| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()));
        images.sort_by(|a, b| b.modified_ms.cmp(&a.modified_ms));

        Ok(HdOverview {
            hd_root: hd_root.to_string_lossy().to_string(),
            hd_label,
            drive,
            counts,
            root_folders,
            movies,
            series,
            images,
            elapsed_ms: started.elapsed().as_millis() as u64,
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn search_files(
    root: String,
    query: String,
    max_results: Option<usize>,
) -> Result<SearchResult, String> {
    tokio::task::spawn_blocking(move || {
        let started = Instant::now();
        let q = query.trim().to_ascii_lowercase();
        if q.is_empty() {
            return Ok(SearchResult {
                query,
                entries: Vec::new(),
                elapsed_ms: 0,
                truncated: false,
            });
        }
        let limit = max_results.unwrap_or(200);
        let mut entries = Vec::new();
        let mut truncated = false;

        let walker = WalkDir::new(&root).max_depth(8).into_iter();
        for entry_res in walker.filter_entry(|e| {
            if e.depth() == 0 {
                return true;
            }
            if e.file_type().is_dir() {
                let name = e.file_name().to_string_lossy();
                if is_ignored_dir_name(&name) {
                    return false;
                }
            }
            true
        }) {
            let Ok(de) = entry_res else { continue };
            if de.depth() == 0 {
                continue;
            }
            let name = de.file_name().to_string_lossy().to_ascii_lowercase();
            if name.contains(&q) {
                if let Some(fe) = build_file_entry(de.path(), false) {
                    entries.push(fe);
                    if entries.len() >= limit {
                        truncated = true;
                        break;
                    }
                }
            }
        }

        entries.sort_by(|a, b| {
            b.is_dir
                .cmp(&a.is_dir)
                .then_with(|| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()))
        });

        Ok(SearchResult {
            query,
            entries,
            elapsed_ms: started.elapsed().as_millis() as u64,
            truncated,
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn get_thumbnail(
    state: State<'_, AppRuntimeState>,
    path: String,
) -> Result<String, String> {
    let _permit = state
        .thumb_semaphore
        .clone()
        .acquire_owned()
        .await
        .map_err(|e| e.to_string())?;

    let thumbs_dir = state.thumbs_dir.clone();
    let ffmpeg_ok = state.ffmpeg_available;

    tokio::task::spawn_blocking(move || {
        let p = PathBuf::from(&path);
        let meta = fs::metadata(&p).map_err(|e| e.to_string())?;
        let modified_ms = sys_time_to_ms(meta.modified());
        let size = meta.len();
        let out = generate_thumbnail_sync(&thumbs_dir, &p, modified_ms, size, ffmpeg_ok)?;
        Ok(out.to_string_lossy().to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn get_item_details(
    state: State<'_, AppRuntimeState>,
    path: String,
) -> Result<ItemDetails, String> {
    let ffprobe_ok = state.ffprobe_available;
    let entry_probe = path.clone();

    let (cache_key, entry_opt) = tokio::task::spawn_blocking(move || {
        let p = PathBuf::from(&entry_probe);
        let entry = build_file_entry(&p, true);
        let key = entry
            .as_ref()
            .map(|e| format!("{}|{}|{}", e.path.to_ascii_lowercase(), e.modified_ms, e.size));
        (key, entry)
    })
    .await
    .map_err(|e| e.to_string())?;

    let entry = entry_opt.ok_or_else(|| "Item não encontrado".to_string())?;

    let cached_vm = if let Some(ref k) = cache_key {
        state
            .video_meta_cache
            .lock()
            .ok()
            .and_then(|c| c.get(k).cloned())
    } else {
        None
    };

    let need_probe = is_video_ext(&entry.extension) && ffprobe_ok && cached_vm.is_none();
    let entry_for_task = entry.clone();

    let (image_dimensions, video_meta, folder_direct_items) =
        tokio::task::spawn_blocking(move || {
            let p = PathBuf::from(&entry_for_task.path);
            let mut image_dimensions = None;
            let mut video_meta = cached_vm;
            let mut folder_direct_items = None;

            if entry_for_task.is_dir {
                folder_direct_items = entry_for_task.child_count;
            } else if is_image_ext(&entry_for_task.extension) {
                image_dimensions = image::image_dimensions(&p).ok();
            } else if need_probe {
                video_meta = probe_video_sync(&p);
            }
            (image_dimensions, video_meta, folder_direct_items)
        })
        .await
        .map_err(|e| e.to_string())?;

    if need_probe {
        if let (Some(ref k), Some(ref vm)) = (&cache_key, &video_meta) {
            if let Ok(mut guard) = state.video_meta_cache.lock() {
                guard.insert(k.clone(), vm.clone());
                let _ = state.save_video_meta_cache(&guard);
            }
        }
    }

    Ok(ItemDetails {
        entry,
        image_dimensions,
        video_meta,
        folder_direct_items,
    })
}

#[tauri::command]
pub async fn calculate_folder_size(path: String) -> Result<FolderSizeResult, String> {
    tokio::task::spawn_blocking(move || {
        let started = Instant::now();
        let mut total_bytes: u64 = 0;
        let mut file_count: u64 = 0;
        let mut dir_count: u64 = 0;

        for de in WalkDir::new(&path).into_iter().flatten() {
            if de.depth() == 0 {
                continue;
            }
            if let Ok(meta) = de.metadata() {
                if meta.is_dir() {
                    dir_count += 1;
                } else {
                    file_count += 1;
                    total_bytes = total_bytes.saturating_add(meta.len());
                }
            }
        }

        Ok(FolderSizeResult {
            path,
            total_bytes,
            file_count,
            dir_count,
            elapsed_ms: started.elapsed().as_millis() as u64,
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn calculate_hashes(path: String) -> Result<HashResult, String> {
    tokio::task::spawn_blocking(move || {
        let started = Instant::now();
        let mut file = File::open(&path).map_err(|e| format!("Erro ao abrir arquivo: {e}"))?;
        let mut md5_hasher = Md5::new();
        let mut sha_hasher = Sha256::new();
        let mut buf = vec![0u8; 256 * 1024];

        loop {
            let n = file.read(&mut buf).map_err(|e| e.to_string())?;
            if n == 0 {
                break;
            }
            md5_hasher.update(&buf[..n]);
            sha_hasher.update(&buf[..n]);
        }

        Ok(HashResult {
            path,
            md5: hex::encode(md5_hasher.finalize()),
            sha256: hex::encode(sha_hasher.finalize()),
            elapsed_ms: started.elapsed().as_millis() as u64,
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn read_text_preview(path: String) -> Result<TextPreviewResult, String> {
    tokio::task::spawn_blocking(move || {
        const MAX_BYTES: usize = 64 * 1024;
        let meta = fs::metadata(&path).map_err(|e| e.to_string())?;
        let total_bytes = meta.len();
        let mut file = File::open(&path).map_err(|e| e.to_string())?;
        let mut buf = vec![0u8; MAX_BYTES.min(total_bytes as usize)];
        let read = file.read(&mut buf).map_err(|e| e.to_string())?;
        buf.truncate(read);
        let content = String::from_utf8_lossy(&buf).to_string();
        Ok(TextPreviewResult {
            path,
            content,
            truncated: total_bytes > MAX_BYTES as u64,
            total_bytes,
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn open_item(path: String) -> Result<(), String> {
    open::that(&path).map_err(|e| format!("Falha ao abrir: {e}"))
}

#[tauri::command]
pub fn reveal_in_explorer(path: String) -> Result<(), String> {
    Command::new("explorer.exe")
        .arg(format!("/select,{path}"))
        .spawn()
        .map_err(|e| format!("Falha ao abrir Explorer: {e}"))?;
    Ok(())
}

#[tauri::command]
pub fn create_folder(parent: String, name: String) -> Result<String, String> {
    let clean = name.trim();
    if clean.is_empty() {
        return Err("Nome da pasta não pode ser vazio".to_string());
    }
    let dest = Path::new(&parent).join(clean);
    if dest.exists() {
        return Err("Já existe um item com esse nome".to_string());
    }
    fs::create_dir(&dest).map_err(|e| format!("Erro ao criar pasta: {e}"))?;
    Ok(dest.to_string_lossy().to_string())
}

#[tauri::command]
pub fn rename_item(path: String, new_name: String) -> Result<String, String> {
    let clean = new_name.trim();
    if clean.is_empty() {
        return Err("Novo nome não pode ser vazio".to_string());
    }
    let src = PathBuf::from(&path);
    let parent = src
        .parent()
        .ok_or_else(|| "Não é possível renomear a raiz da unidade".to_string())?;
    let dest = parent.join(clean);
    if dest.exists() && src.to_string_lossy().to_ascii_lowercase() != dest.to_string_lossy().to_ascii_lowercase() {
        return Err("Já existe um item com esse nome".to_string());
    }
    fs::rename(&src, &dest).map_err(|e| format!("Erro ao renomear: {e}"))?;
    Ok(dest.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn copy_or_move_items(
    sources: Vec<String>,
    dest_dir: String,
    is_move: bool,
) -> Result<CopyMoveResult, String> {
    tokio::task::spawn_blocking(move || {
        let dest_root = PathBuf::from(&dest_dir);
        if !dest_root.is_dir() {
            return Err("Pasta de destino inválida".to_string());
        }
        let mut succeeded = Vec::new();
        let mut failed = Vec::new();

        for src_str in sources {
            let src = PathBuf::from(&src_str);
            let Some(name) = src.file_name().and_then(|n| n.to_str()) else {
                failed.push(format!("{src_str}: nome inválido"));
                continue;
            };
            let dest = unique_dest_path(&dest_root, name);

            let res: Result<(), std::io::Error> = if is_move {
                match fs::rename(&src, &dest) {
                    Ok(()) => Ok(()),
                    Err(_) => {
                        // Fallback para cross-device move (ex: C:\ -> H:\)
                        if src.is_dir() {
                            copy_dir_recursive(&src, &dest).and_then(|_| fs::remove_dir_all(&src))
                        } else {
                            fs::copy(&src, &dest).and_then(|_| fs::remove_file(&src))
                        }
                    }
                }
            } else if src.is_dir() {
                copy_dir_recursive(&src, &dest)
            } else {
                fs::copy(&src, &dest).map(|_| ())
            };

            match res {
                Ok(()) => succeeded.push(dest.to_string_lossy().to_string()),
                Err(e) => failed.push(format!("{name}: {e}")),
            }
        }

        Ok(CopyMoveResult { succeeded, failed })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn delete_to_trash(paths: Vec<String>) -> Result<(), String> {
    tokio::task::spawn_blocking(move || {
        trash::delete_all(paths).map_err(|e| format!("Falha ao enviar para Lixeira: {e}"))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn set_item_tags(
    state: State<'_, AppRuntimeState>,
    path: String,
    tags: Vec<String>,
) -> Result<PersistedState, String> {
    let mut persisted = state.persisted.lock().map_err(|e| e.to_string())?;
    let key = path;
    if tags.is_empty() {
        persisted.tags.remove(&key);
    } else {
        persisted.tags.insert(key, tags);
    }
    state.save_state(&persisted)?;
    Ok(persisted.clone())
}

#[tauri::command]
pub fn toggle_pin(
    state: State<'_, AppRuntimeState>,
    path: String,
    label: String,
) -> Result<PersistedState, String> {
    let mut persisted = state.persisted.lock().map_err(|e| e.to_string())?;
    let norm = path.to_ascii_lowercase();
    if let Some(idx) = persisted
        .pinned
        .iter()
        .position(|p| p.path.to_ascii_lowercase() == norm)
    {
        persisted.pinned.remove(idx);
    } else {
        persisted.pinned.push(PinnedItem {
            label,
            path,
            icon: "folder".to_string(),
        });
    }
    state.save_state(&persisted)?;
    Ok(persisted.clone())
}

#[tauri::command]
pub fn reorder_pinned(
    state: State<'_, AppRuntimeState>,
    pinned: Vec<PinnedItem>,
) -> Result<PersistedState, String> {
    let mut persisted = state.persisted.lock().map_err(|e| e.to_string())?;
    persisted.pinned = pinned;
    state.save_state(&persisted)?;
    Ok(persisted.clone())
}

#[tauri::command]
pub fn save_preferences(
    state: State<'_, AppRuntimeState>,
    preferences: Preferences,
) -> Result<PersistedState, String> {
    let mut persisted = state.persisted.lock().map_err(|e| e.to_string())?;
    persisted.preferences = preferences;
    state.save_state(&persisted)?;
    Ok(persisted.clone())
}

#[tauri::command]
pub fn set_window_backdrop(
    window: tauri::WebviewWindow,
    r: u8,
    g: u8,
    b: u8,
    a: u8,
) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        if window_vibrancy::apply_acrylic(&window, Some((r, g, b, a))).is_err() {
            let is_dark = (0.299 * r as f32 + 0.587 * g as f32 + 0.114 * b as f32) < 140.0;
            let _ = window_vibrancy::apply_mica(&window, Some(is_dark));
        }
    }
    Ok(())
}

#[tauri::command]
pub async fn clear_thumbnail_cache(
    state: State<'_, AppRuntimeState>,
) -> Result<ClearCacheResult, String> {
    let thumbs_dir = state.thumbs_dir.clone();
    tokio::task::spawn_blocking(move || {
        let mut removed_files = 0u64;
        let mut freed_bytes = 0u64;
        if let Ok(rd) = fs::read_dir(&thumbs_dir) {
            for item in rd.flatten() {
                let p = item.path();
                if let Ok(meta) = fs::metadata(&p) {
                    if meta.is_file() {
                        let sz = meta.len();
                        if fs::remove_file(&p).is_ok() {
                            removed_files += 1;
                            freed_bytes = freed_bytes.saturating_add(sz);
                        }
                    }
                }
            }
        }
        Ok(ClearCacheResult {
            removed_files,
            freed_bytes,
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn get_cinema_library(
    state: State<'_, AppRuntimeState>,
    root: Option<String>,
    force_refresh: Option<bool>,
) -> Result<CinemaLibrary, String> {
    if !force_refresh.unwrap_or(false) && root.is_none() {
        let now = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);
        if let Ok(guard) = state.cinema_cache.lock() {
            if let Some((ts, ref cached_lib)) = *guard {
                if now.saturating_sub(ts) < 20 {
                    return Ok(cached_lib.clone());
                }
            }
        }
    }

    let hd_root = root
        .clone()
        .map(PathBuf::from)
        .unwrap_or_else(|| state.hd_root.clone());

    let media_index: HashMap<String, MediaMetadata> = state
        .media_index
        .lock()
        .map_err(|e| e.to_string())?
        .clone();
    let watch_history: Vec<WatchHistoryEntry> = state
        .persisted
        .lock()
        .map_err(|e| e.to_string())?
        .watch_history
        .clone();

    let res: Result<CinemaLibrary, String> = tokio::task::spawn_blocking(move || {
        let started = Instant::now();
        let watched_paths: HashSet<String> = watch_history
            .iter()
            .filter(|w| w.watched)
            .map(|w| w.path.to_ascii_lowercase())
            .collect();

        let mut movies: Vec<CinemaMovie> = Vec::new();
        let mut collection_buckets: BTreeMap<String, (String, bool, Vec<CinemaMovie>)> =
            BTreeMap::new();
        let mut series_map: BTreeMap<String, (String, String, Vec<LocalEpisode>)> = BTreeMap::new();

        let walker = WalkDir::new(&hd_root).max_depth(5).into_iter();
        for entry_res in walker.filter_entry(|e| {
            if e.depth() == 0 {
                return true;
            }
            if e.file_type().is_dir() {
                let name = e.file_name().to_string_lossy();
                if is_ignored_dir_name(&name) {
                    return false;
                }
            }
            true
        }) {
            let Ok(de) = entry_res else { continue };
            if de.depth() == 0 || de.file_type().is_dir() {
                continue;
            }
            let p = de.path();
            let Some(fe) = build_file_entry(p, false) else {
                continue;
            };
            if fe.is_hidden {
                continue;
            }

            match fe.category.as_str() {
                "movie" => {
                    let (clean_t, year_u32) = clean_movie_query(&fe.name);
                    let year = year_u32
                        .map(|y| y.to_string())
                        .or_else(|| fe.parsed_year.clone());
                    let item_key = format!("movie:{}", fe.path.to_ascii_lowercase());
                    let metadata = media_index.get(&item_key).cloned();
                    let watched = watched_paths.contains(&fe.path.to_ascii_lowercase());
                    let detected_col = detect_movie_collection(p, &hd_root, &clean_t);
                    let collection_name = detected_col.as_ref().map(|(_, name, _)| name.clone());
                    let movie = CinemaMovie {
                        item_key,
                        entry: fe,
                        local_title: clean_t,
                        year,
                        metadata,
                        watched,
                        collection_name,
                    };
                    if let Some((col_id, col_name, from_subfolder)) = detected_col {
                        let bucket = collection_buckets
                            .entry(col_id)
                            .or_insert_with(|| (col_name, false, Vec::new()));
                        if from_subfolder {
                            bucket.1 = true;
                        }
                        bucket.2.push(movie.clone());
                    }
                    movies.push(movie);
                }
                "series" => {
                    let parent_name = p
                        .parent()
                        .and_then(|par| par.file_name())
                        .and_then(|n| n.to_str())
                        .unwrap_or("Série");
                    let series_name = clean_series_name(parent_name);
                    let norm_key = strip_diacritics(&series_name).to_ascii_lowercase();
                    let item_key = format!("series:{norm_key}");
                    let (season, episode) = parse_season_episode(&fe.name).unwrap_or((1, 0));
                    let folder_path = p
                        .parent()
                        .map(|x| x.to_string_lossy().to_string())
                        .unwrap_or_else(|| fe.path.clone());
                    let watched = watched_paths.contains(&fe.path.to_ascii_lowercase());
                    let slot = series_map
                        .entry(item_key)
                        .or_insert_with(|| (series_name, folder_path, Vec::new()));
                    slot.2.push(LocalEpisode {
                        entry: fe,
                        season,
                        episode,
                        watched,
                    });
                }
                _ => {}
            }
        }

        movies.sort_by(|a, b| {
            a.local_title
                .to_ascii_lowercase()
                .cmp(&b.local_title.to_ascii_lowercase())
        });

        let mut collections: Vec<CinemaCollection> = collection_buckets
            .into_iter()
            .filter_map(|(id, (name, from_subfolder, mut col_movies))| {
                if !from_subfolder && col_movies.len() < 2 {
                    return None;
                }
                col_movies.sort_by(|a, b| {
                    let ya = a
                        .year
                        .as_deref()
                        .and_then(|s| s.parse::<u32>().ok())
                        .unwrap_or(9999);
                    let yb = b
                        .year
                        .as_deref()
                        .and_then(|s| s.parse::<u32>().ok())
                        .unwrap_or(9999);
                    ya.cmp(&yb).then_with(|| {
                        a.local_title
                            .to_ascii_lowercase()
                            .cmp(&b.local_title.to_ascii_lowercase())
                    })
                });
                let poster_path = col_movies
                    .iter()
                    .find_map(|m| m.metadata.as_ref().and_then(|md| md.poster_path.clone()));
                let background_path = col_movies
                    .iter()
                    .find_map(|m| m.metadata.as_ref().and_then(|md| md.background_path.clone()));
                let logo_path = col_movies
                    .iter()
                    .find_map(|m| m.metadata.as_ref().and_then(|md| md.logo_path.clone()));
                let watched_count = col_movies.iter().filter(|m| m.watched).count();
                Some(CinemaCollection {
                    id,
                    name,
                    movies: col_movies,
                    poster_path,
                    background_path,
                    logo_path,
                    watched_count,
                })
            })
            .collect();
        collections.sort_by(|a, b| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()));

        let mut series: Vec<CinemaSeries> = series_map
            .into_iter()
            .map(|(item_key, (name, folder_path, mut episodes))| {
                episodes.sort_by(|a, b| {
                    a.season
                        .cmp(&b.season)
                        .then_with(|| a.episode.cmp(&b.episode))
                        .then_with(|| {
                            a.entry
                                .name
                                .to_ascii_lowercase()
                                .cmp(&b.entry.name.to_ascii_lowercase())
                        })
                });
                let seasons: Vec<u32> = episodes
                    .iter()
                    .map(|e| e.season)
                    .collect::<BTreeSet<_>>()
                    .into_iter()
                    .collect();
                let metadata = media_index.get(&item_key).cloned();
                CinemaSeries {
                    item_key,
                    name,
                    folder_path,
                    episodes,
                    seasons,
                    metadata,
                }
            })
            .collect();

        series.sort_by(|a, b| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()));

        let mut continue_watching = watch_history;
        continue_watching.sort_by(|a, b| b.last_opened_ms.cmp(&a.last_opened_ms));
        continue_watching.truncate(20);

        Ok(CinemaLibrary {
            movies,
            collections,
            series,
            continue_watching,
            elapsed_ms: started.elapsed().as_millis() as u64,
        })
    })
    .await
    .map_err(|e| e.to_string())?;

    let lib = res?;
    if root.is_none() {
        let now = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);
        if let Ok(mut guard) = state.cinema_cache.lock() {
            *guard = Some((now, lib.clone()));
        }
    }
    Ok(lib)
}

#[tauri::command]
pub async fn fetch_media_metadata(
    state: State<'_, AppRuntimeState>,
    item_key: String,
    local_title: String,
    year: Option<String>,
    media_type: String,
    imdb_id_override: Option<String>,
    force_refresh: Option<bool>,
    local_seasons: Option<Vec<u32>>,
) -> Result<MediaMetadata, String> {
    let force = force_refresh.unwrap_or(false);
    let cached_opt = if !force && imdb_id_override.is_none() {
        state
            .media_index
            .lock()
            .map_err(|e| e.to_string())?
            .get(&item_key)
            .cloned()
    } else {
        None
    };

    if let Some(meta) = cached_opt {
        if meta.lang.as_deref() == Some(PTBR_LANG_TAG) {
            return Ok(meta);
        }
        // Cache antigo em inglês ou tradução pendente: traduz reaproveitando pôster/banner/logo já salvos
        let _permit = state
            .meta_semaphore
            .clone()
            .acquire_owned()
            .await
            .map_err(|e| e.to_string())?;
        let translated = translate_cached_metadata(
            &state.http_client,
            meta,
            local_seasons.as_deref(),
        )
        .await;
        let mut idx = state.media_index.lock().map_err(|e| e.to_string())?;
        idx.insert(item_key, translated.clone());
        let _ = state.save_media_index(&idx);
        state.invalidate_cinema_cache();
        return Ok(translated);
    }

    let _permit = state
        .meta_semaphore
        .clone()
        .acquire_owned()
        .await
        .map_err(|e| e.to_string())?;

    let year_u32 = year.as_deref().and_then(|s| s.trim().parse::<u32>().ok());
    let fetched = fetch_and_cache_metadata(
        &state.http_client,
        &state.media_cache_dir,
        &item_key,
        &local_title,
        year_u32,
        &media_type,
        imdb_id_override.as_deref(),
        local_seasons.as_deref(),
    )
    .await?;

    {
        let mut idx = state.media_index.lock().map_err(|e| e.to_string())?;
        idx.insert(item_key, fetched.clone());
        let _ = state.save_media_index(&idx);
    }
    state.invalidate_cinema_cache();

    Ok(fetched)
}

#[tauri::command]
pub async fn search_imdb_candidates(
    state: State<'_, AppRuntimeState>,
    query: String,
    media_type: Option<String>,
) -> Result<Vec<ImdbCandidate>, String> {
    let mut cands = search_imdb_raw(&state.http_client, &query).await?;
    if let Some(mt) = media_type {
        cands.sort_by(|a, b| {
            crate::media_meta::score_imdb_candidate(b, &query, None, &mt)
                .cmp(&crate::media_meta::score_imdb_candidate(a, &query, None, &mt))
        });
    }
    Ok(cands)
}

#[tauri::command]
pub fn record_watch_event(
    state: State<'_, AppRuntimeState>,
    path: String,
    item_key: String,
    title: String,
    media_type: String,
    season: Option<u32>,
    episode: Option<u32>,
    watched: bool,
) -> Result<Vec<WatchHistoryEntry>, String> {
    let now_ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);

    let mut persisted = state.persisted.lock().map_err(|e| e.to_string())?;
    let path_norm = path.to_ascii_lowercase();
    if let Some(existing) = persisted
        .watch_history
        .iter_mut()
        .find(|w| w.path.to_ascii_lowercase() == path_norm)
    {
        existing.last_opened_ms = now_ms;
        existing.watched = watched;
        existing.title = title;
        existing.item_key = item_key;
        existing.season = season;
        existing.episode = episode;
    } else {
        persisted.watch_history.push(WatchHistoryEntry {
            path,
            item_key,
            title,
            media_type,
            season,
            episode,
            last_opened_ms: now_ms,
            watched,
        });
    }

    persisted
        .watch_history
        .sort_by(|a, b| b.last_opened_ms.cmp(&a.last_opened_ms));
    if persisted.watch_history.len() > 100 {
        persisted.watch_history.truncate(100);
    }

    state.save_state(&persisted)?;
    state.invalidate_cinema_cache();
    Ok(persisted.watch_history.clone())
}

#[tauri::command]
pub async fn list_tagged_items(
    state: State<'_, AppRuntimeState>,
    tag: String,
) -> Result<Vec<FileEntry>, String> {
    let paths: Vec<String> = {
        let persisted = state.persisted.lock().map_err(|e| e.to_string())?;
        persisted
            .tags
            .iter()
            .filter(|(_, list)| list.iter().any(|t| t == &tag))
            .map(|(p, _)| p.clone())
            .collect()
    };

    tokio::task::spawn_blocking(move || {
        let mut items: Vec<FileEntry> = paths
            .into_iter()
            .filter_map(|p| build_file_entry(Path::new(&p), true))
            .collect();
        items.sort_by(|a, b| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()));
        Ok(items)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_title_and_year() {
        assert_eq!(
            parse_title_and_year("007 - Quantum of Solace (2008).mkv", false),
            (Some("007 - Quantum of Solace".to_string()), Some("2008".to_string()))
        );
        assert_eq!(
            parse_title_and_year("Zodiac (2007) - Director's Cut.mkv", false),
            (Some("Zodiac - Director's Cut".to_string()), Some("2007".to_string()))
        );
        assert_eq!(
            parse_title_and_year("The Sopranos - S01E01.mp4", false),
            (Some("The Sopranos - S01E01".to_string()), None)
        );
    }

    #[test]
    fn test_classify_entry() {
        assert_eq!(
            classify_entry(
                Path::new(r"H:\Filmes\Flow (2024).mkv"),
                "Flow (2024).mkv",
                false,
                "mkv"
            ),
            "movie"
        );
        assert_eq!(
            classify_entry(
                Path::new(r"H:\Series\The Sopranos - S01\The Sopranos - S01E01.mp4"),
                "The Sopranos - S01E01.mp4",
                false,
                "mp4"
            ),
            "series"
        );
        assert_eq!(
            classify_entry(
                Path::new(r"H:\Outros\clipe_S02E05.mkv"),
                "clipe_S02E05.mkv",
                false,
                "mkv"
            ),
            "series"
        );
        assert_eq!(
            classify_entry(
                Path::new(r"H:\memorycardps2.png"),
                "memorycardps2.png",
                false,
                "png"
            ),
            "image"
        );
        assert_eq!(
            classify_entry(Path::new(r"H:\Filmes"), "Filmes", true, ""),
            "folder"
        );
    }

    #[test]
    fn test_legacy_state_json_deserializes() {
        let legacy = r#"{
            "pinned": [{"label": "Filmes", "path": "H:\\Filmes", "icon": "film"}],
            "tags": {"H:\\Filmes\\Flow (2024).mkv": ["purple"]},
            "preferences": {
                "accent": "violet",
                "glass_opacity": 0.78,
                "show_hidden": false,
                "default_view": "catalog",
                "show_inspector": true
            }
        }"#;
        let parsed: PersistedState = serde_json::from_str(legacy).expect("legacy state should parse");
        assert_eq!(parsed.pinned.len(), 1);
        assert_eq!(parsed.tags.get(r"H:\Filmes\Flow (2024).mkv").unwrap(), &vec!["purple".to_string()]);
        assert_eq!(parsed.preferences.theme_id, "normal");
        assert_eq!(parsed.preferences.font_family, "geist");
        assert!(parsed.preferences.show_sidebar);
        assert!(parsed.preferences.custom_colors.is_none());
        assert_eq!(parsed.preferences.default_view, "catalog");
    }

    #[test]
    fn test_unique_dest_path_creates_suffix() {
        let dir = std::env::temp_dir().join(format!("rustyhd_test_{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        let first = dir.join("filme.mkv");
        fs::write(&first, b"x").unwrap();
        let next = unique_dest_path(&dir, "filme.mkv");
        assert_eq!(next.file_name().unwrap().to_str().unwrap(), "filme (1).mkv");
        let _ = fs::remove_dir_all(&dir);
    }
}
