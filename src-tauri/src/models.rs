use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PinnedItem {
    pub label: String,
    pub path: String,
    pub icon: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ThemeColors {
    pub bg: String,      // Background
    pub line: String,    // Lines
    pub hover: String,   // Hover
    pub active: String,  // Pressed
    pub accent: String,  // Accent
    pub text: String,    // Text
    pub dim: String,     // Captions
}

fn default_theme_id() -> String {
    "normal".to_string()
}

fn default_glass_opacity() -> f32 {
    0.82
}

fn default_view_mode() -> String {
    "catalog".to_string()
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Preferences {
    #[serde(default = "default_theme_id")]
    pub theme_id: String,
    #[serde(default)]
    pub custom_colors: Option<ThemeColors>,
    #[serde(default)]
    pub accent: String,
    #[serde(default = "default_glass_opacity")]
    pub glass_opacity: f32,    // 0.50 ..= 1.00
    #[serde(default)]
    pub show_hidden: bool,
    #[serde(default = "default_view_mode")]
    pub default_view: String,  // "catalog" | "grid" | "list"
    #[serde(default = "default_true")]
    pub show_inspector: bool,
}

impl Default for Preferences {
    fn default() -> Self {
        Self {
            theme_id: default_theme_id(),
            custom_colors: None,
            accent: "violet".to_string(),
            glass_opacity: default_glass_opacity(),
            show_hidden: false,
            default_view: default_view_mode(),
            show_inspector: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct PersistedState {
    pub pinned: Vec<PinnedItem>,
    pub tags: HashMap<String, Vec<String>>,
    pub preferences: Preferences,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppContext {
    pub hd_root: String,
    pub hd_label: String,
    pub data_dir: String,
    pub ffmpeg_available: bool,
    pub ffprobe_available: bool,
    pub state: PersistedState,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DriveInfo {
    pub name: String,
    pub mount_point: String,
    pub file_system: String,
    pub total_bytes: u64,
    pub available_bytes: u64,
    pub used_bytes: u64,
    pub is_removable: bool,
    pub is_current_hd: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub size: u64,
    pub modified_ms: u64,
    pub created_ms: u64,
    pub extension: String,
    /// "folder" | "movie" | "series" | "video" | "image" | "audio" | "archive" | "code" | "document" | "other"
    pub category: String,
    pub parsed_title: Option<String>,
    pub parsed_year: Option<String>,
    pub is_hidden: bool,
    pub child_count: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DirListing {
    pub path: String,
    pub entries: Vec<FileEntry>,
    pub elapsed_ms: u64,
    pub total_size: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct CategoryCounts {
    pub total: u32,
    pub folders: u32,
    pub movies: u32,
    pub series: u32,
    pub videos: u32,
    pub images: u32,
    pub audio: u32,
    pub archives: u32,
    pub documents: u32,
    pub code: u32,
    pub other: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HdOverview {
    pub hd_root: String,
    pub hd_label: String,
    pub drive: Option<DriveInfo>,
    pub counts: CategoryCounts,
    pub root_folders: Vec<FileEntry>,
    pub movies: Vec<FileEntry>,
    pub series: Vec<FileEntry>,
    pub images: Vec<FileEntry>,
    pub elapsed_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchResult {
    pub query: String,
    pub entries: Vec<FileEntry>,
    pub elapsed_ms: u64,
    pub truncated: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VideoMeta {
    pub duration_secs: Option<f64>,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub video_codec: Option<String>,
    pub audio_codec: Option<String>,
    pub audio_tracks: Vec<String>,
    pub subtitle_tracks: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ItemDetails {
    pub entry: FileEntry,
    pub image_dimensions: Option<(u32, u32)>,
    pub video_meta: Option<VideoMeta>,
    pub folder_direct_items: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FolderSizeResult {
    pub path: String,
    pub total_bytes: u64,
    pub file_count: u64,
    pub dir_count: u64,
    pub elapsed_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HashResult {
    pub path: String,
    pub md5: String,
    pub sha256: String,
    pub elapsed_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TextPreviewResult {
    pub path: String,
    pub content: String,
    pub truncated: bool,
    pub total_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CopyMoveResult {
    pub succeeded: Vec<String>,
    pub failed: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClearCacheResult {
    pub removed_files: u64,
    pub freed_bytes: u64,
}
