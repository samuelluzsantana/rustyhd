use crate::models::{CinemaLibrary, MediaMetadata, PersistedState, PinnedItem, Preferences, VideoMeta};
use reqwest::Client;
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use sysinfo::Disks;
use tokio::sync::Semaphore;

pub struct AppRuntimeState {
    pub hd_root: PathBuf,
    pub hd_label: String,
    pub data_dir: PathBuf,
    pub thumbs_dir: PathBuf,
    pub media_cache_dir: PathBuf,
    pub media_index_file: PathBuf,
    pub video_meta_cache_file: PathBuf,
    pub state_file: PathBuf,
    pub ffmpeg_available: bool,
    pub ffprobe_available: bool,
    pub persisted: Mutex<PersistedState>,
    pub media_index: Mutex<HashMap<String, MediaMetadata>>,
    pub video_meta_cache: Mutex<HashMap<String, VideoMeta>>,
    pub cinema_cache: Mutex<Option<(u64, CinemaLibrary)>>,
    pub http_client: Client,
    pub thumb_semaphore: Arc<Semaphore>,
    pub meta_semaphore: Arc<Semaphore>,
}

fn extract_drive_root(path: &Path) -> Option<PathBuf> {
    let s = path.to_string_lossy();
    let bytes = s.as_bytes();
    if bytes.len() >= 2 && bytes[1] == b':' && bytes[0].is_ascii_alphabetic() {
        let drive = format!("{}:\\", (bytes[0] as char).to_ascii_uppercase());
        return Some(PathBuf::from(drive));
    }
    None
}

fn detect_hd_root() -> PathBuf {
    let exe_root = std::env::current_exe()
        .ok()
        .and_then(|p| {
            // If running from dev target dir (e.g., C:\Users\...\AppData\Local\rustyhd-target),
            // prefer current_dir() if it points to a different drive (like H:\tools\hd-viewer).
            let lower = p.to_string_lossy().to_lowercase();
            if lower.contains("rustyhd-target") || lower.contains("\\target\\debug\\") || lower.contains("\\target\\release\\") {
                None
            } else {
                extract_drive_root(&p)
            }
        });

    if let Some(root) = exe_root {
        if root.exists() {
            return root;
        }
    }

    if let Ok(cwd) = std::env::current_dir() {
        if let Some(root) = extract_drive_root(&cwd) {
            if root.exists() {
                return root;
            }
        }
    }

    std::env::current_exe()
        .ok()
        .and_then(|p| extract_drive_root(&p))
        .unwrap_or_else(|| PathBuf::from("H:\\"))
}

fn detect_hd_label(hd_root: &Path) -> String {
    let target = hd_root.to_string_lossy().to_lowercase();
    let disks = Disks::new_with_refreshed_list();
    for disk in disks.list() {
        let mp = disk.mount_point().to_string_lossy().to_lowercase();
        if mp == target || mp.trim_end_matches('\\') == target.trim_end_matches('\\') {
            let name = disk.name().to_string_lossy().trim().to_string();
            if !name.is_empty() {
                return name;
            }
        }
    }
    let letter = target.chars().next().unwrap_or('H').to_ascii_uppercase();
    format!("Disco Local ({letter}:)")
}

fn default_pins(hd_root: &Path, hd_label: &str) -> Vec<PinnedItem> {
    let mut pins = vec![PinnedItem {
        label: hd_label.to_string(),
        path: hd_root.to_string_lossy().to_string(),
        icon: "drive".to_string(),
    }];

    let candidates = [
        ("Filmes", "film"),
        ("Series", "tv"),
        ("Séries", "tv"),
        ("Imagens", "image"),
        ("Fotos", "image"),
        ("Músicas", "music"),
        ("Musicas", "music"),
        ("Documentos", "file-text"),
        ("Downloads", "download"),
        ("tools", "wrench"),
    ];

    for (folder, icon) in candidates {
        let p = hd_root.join(folder);
        if p.is_dir() {
            pins.push(PinnedItem {
                label: folder.to_string(),
                path: p.to_string_lossy().to_string(),
                icon: icon.to_string(),
            });
        }
    }
    pins
}

fn check_tool(name: &str) -> bool {
    let mut cmd = std::process::Command::new(name);
    cmd.arg("-version");
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000);
    }
    cmd.output().map(|o| o.status.success()).unwrap_or(false)
}

impl AppRuntimeState {
    pub fn init() -> Self {
        let hd_root = detect_hd_root();
        let hd_label = detect_hd_label(&hd_root);

        let data_dir = hd_root.join("tools").join("hd-viewer").join(".rustyhd-data");
        let thumbs_dir = data_dir.join("thumbs");
        let media_cache_dir = data_dir.join("media-cache");
        let media_index_file = media_cache_dir.join("index.json");
        let video_meta_cache_file = data_dir.join("video-meta-cache.json");
        let state_file = data_dir.join("state.json");

        let _ = fs::create_dir_all(&thumbs_dir);
        let _ = fs::create_dir_all(media_cache_dir.join("assets"));

        let media_index: HashMap<String, MediaMetadata> = if media_index_file.exists() {
            fs::read_to_string(&media_index_file)
                .ok()
                .and_then(|raw| serde_json::from_str(&raw).ok())
                .unwrap_or_default()
        } else {
            HashMap::new()
        };

        let video_meta_cache: HashMap<String, VideoMeta> = if video_meta_cache_file.exists() {
            fs::read_to_string(&video_meta_cache_file)
                .ok()
                .and_then(|raw| serde_json::from_str(&raw).ok())
                .unwrap_or_default()
        } else {
            HashMap::new()
        };

        let http_client = Client::builder()
            .timeout(Duration::from_secs(12))
            .build()
            .unwrap_or_else(|_| Client::new());

        let mut persisted = if state_file.exists() {
            fs::read_to_string(&state_file)
                .ok()
                .and_then(|raw| serde_json::from_str::<PersistedState>(&raw).ok())
                .unwrap_or_default()
        } else {
            PersistedState {
                pinned: default_pins(&hd_root, &hd_label),
                tags: Default::default(),
                preferences: Preferences::default(),
                watch_history: Vec::new(),
            }
        };

        if persisted.pinned.is_empty() {
            persisted.pinned = default_pins(&hd_root, &hd_label);
        }

        // Persist initial state if file didn't exist yet
        if !state_file.exists() {
            if let Ok(json) = serde_json::to_string_pretty(&persisted) {
                let _ = fs::write(&state_file, json);
            }
        }

        let ffmpeg_available = check_tool("ffmpeg");
        let ffprobe_available = check_tool("ffprobe");

        Self {
            hd_root,
            hd_label,
            data_dir,
            thumbs_dir,
            media_cache_dir,
            media_index_file,
            video_meta_cache_file,
            state_file,
            ffmpeg_available,
            ffprobe_available,
            persisted: Mutex::new(persisted),
            media_index: Mutex::new(media_index),
            video_meta_cache: Mutex::new(video_meta_cache),
            cinema_cache: Mutex::new(None),
            http_client,
            thumb_semaphore: Arc::new(Semaphore::new(3)),
            meta_semaphore: Arc::new(Semaphore::new(3)),
        }
    }

    pub fn save_state(&self, state: &PersistedState) -> Result<(), String> {
        fs::create_dir_all(&self.data_dir).map_err(|e| e.to_string())?;
        let json = serde_json::to_string_pretty(state).map_err(|e| e.to_string())?;
        fs::write(&self.state_file, json).map_err(|e| e.to_string())
    }

    pub fn save_media_index(&self, index: &HashMap<String, MediaMetadata>) -> Result<(), String> {
        fs::create_dir_all(&self.media_cache_dir).map_err(|e| e.to_string())?;
        let json = serde_json::to_string_pretty(index).map_err(|e| e.to_string())?;
        fs::write(&self.media_index_file, json).map_err(|e| e.to_string())
    }

    pub fn save_video_meta_cache(&self, cache: &HashMap<String, VideoMeta>) -> Result<(), String> {
        fs::create_dir_all(&self.data_dir).map_err(|e| e.to_string())?;
        let json = serde_json::to_string(cache).map_err(|e| e.to_string())?;
        fs::write(&self.video_meta_cache_file, json).map_err(|e| e.to_string())
    }

    pub fn invalidate_cinema_cache(&self) {
        if let Ok(mut guard) = self.cinema_cache.lock() {
            *guard = None;
        }
    }
}
