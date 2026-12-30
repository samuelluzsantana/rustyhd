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

fn default_font_family() -> String {
    "geist".to_string()
}

fn default_nav_order() -> Vec<String> {
    vec!["home".to_string(), "cinema".to_string()]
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

fn default_aero_preset() -> String {
    "ceu".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Preferences {
    #[serde(default = "default_theme_id")]
    pub theme_id: String,
    #[serde(default = "default_font_family")]
    pub font_family: String,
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
    #[serde(default = "default_true")]
    pub show_sidebar: bool,
    #[serde(default = "default_nav_order")]
    pub nav_order: Vec<String>,
    #[serde(default = "default_true")]
    pub ps2_intro_enabled: bool,
    #[serde(default = "default_aero_preset")]
    pub aero_preset: String,
    #[serde(default = "default_true")]
    pub aero_effects: bool,
}

impl Default for Preferences {
    fn default() -> Self {
        Self {
            theme_id: default_theme_id(),
            font_family: default_font_family(),
            custom_colors: None,
            accent: "violet".to_string(),
            glass_opacity: default_glass_opacity(),
            show_hidden: false,
            default_view: default_view_mode(),
            show_inspector: true,
            show_sidebar: true,
            nav_order: default_nav_order(),
            ps2_intro_enabled: true,
            aero_preset: default_aero_preset(),
            aero_effects: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WatchHistoryEntry {
    pub path: String,
    pub item_key: String,
    pub title: String,
    pub media_type: String, // "movie" | "series"
    pub season: Option<u32>,
    pub episode: Option<u32>,
    pub last_opened_ms: u64,
    pub watched: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct PersistedState {
    pub pinned: Vec<PinnedItem>,
    pub tags: HashMap<String, Vec<String>>,
    pub preferences: Preferences,
    #[serde(default)]
    pub watch_history: Vec<WatchHistoryEntry>,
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

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EpisodeMeta {
    pub season: u32,
    pub episode: u32,
    pub name: String,
    pub overview: Option<String>,
    pub released: Option<String>,
    pub thumbnail_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MediaMetadata {
    pub item_key: String,
    pub imdb_id: String,
    pub media_type: String, // "movie" | "series"
    pub title: String,
    pub local_title: String,
    pub year: Option<String>,
    pub release_info: Option<String>,
    pub imdb_rating: Option<String>,
    pub runtime: Option<String>,
    pub genres: Vec<String>,
    pub director: Vec<String>,
    pub cast: Vec<String>,
    pub description: Option<String>,
    pub poster_path: Option<String>,
    pub background_path: Option<String>,
    pub logo_path: Option<String>,
    #[serde(default)]
    pub episodes: Vec<EpisodeMeta>,
    #[serde(default)]
    pub lang: Option<String>,
    pub fetched_at_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ImdbCandidate {
    pub imdb_id: String,
    pub title: String,
    pub year: Option<u32>,
    pub qid: Option<String>,
    pub poster_url: Option<String>,
    pub stars: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CinemaMovie {
    pub item_key: String,
    pub entry: FileEntry,
    pub local_title: String,
    pub year: Option<String>,
    pub metadata: Option<MediaMetadata>,
    pub watched: bool,
    #[serde(default)]
    pub collection_name: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CinemaCollection {
    pub id: String,
    pub name: String,
    pub movies: Vec<CinemaMovie>,
    pub poster_path: Option<String>,
    pub background_path: Option<String>,
    pub logo_path: Option<String>,
    pub watched_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LocalEpisode {
    pub entry: FileEntry,
    pub season: u32,
    pub episode: u32,
    pub watched: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CinemaSeries {
    pub item_key: String,
    pub name: String,
    pub folder_path: String,
    pub episodes: Vec<LocalEpisode>,
    pub seasons: Vec<u32>,
    pub metadata: Option<MediaMetadata>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CinemaLibrary {
    pub movies: Vec<CinemaMovie>,
    #[serde(default)]
    pub collections: Vec<CinemaCollection>,
    pub series: Vec<CinemaSeries>,
    pub continue_watching: Vec<WatchHistoryEntry>,
    pub elapsed_ms: u64,
}
