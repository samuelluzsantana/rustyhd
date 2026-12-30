use crate::models::VideoMeta;
use sha2::{Digest, Sha256};
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

const CREATE_NO_WINDOW: u32 = 0x0800_0000;

pub fn is_image_ext(ext: &str) -> bool {
    matches!(ext, "png" | "jpg" | "jpeg" | "webp" | "gif" | "bmp" | "ico")
}

pub fn is_video_ext(ext: &str) -> bool {
    matches!(ext, "mkv" | "mp4" | "avi" | "mov" | "webm" | "m4v" | "wmv" | "ts")
}

pub fn thumb_cache_path(thumbs_dir: &Path, file_path: &Path, modified_ms: u64, size: u64) -> PathBuf {
    let mut hasher = Sha256::new();
    hasher.update(file_path.to_string_lossy().to_lowercase().as_bytes());
    hasher.update(b"|");
    hasher.update(modified_ms.to_le_bytes());
    hasher.update(b"|");
    hasher.update(size.to_le_bytes());
    let digest = hex::encode(hasher.finalize());
    thumbs_dir.join(format!("{}.jpg", &digest[..16]))
}

pub fn generate_thumbnail_sync(
    thumbs_dir: &Path,
    file_path: &Path,
    modified_ms: u64,
    size: u64,
    ffmpeg_available: bool,
) -> Result<PathBuf, String> {
    let ext = file_path
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .unwrap_or_default();

    let out_path = thumb_cache_path(thumbs_dir, file_path, modified_ms, size);
    if out_path.exists() {
        if let Ok(meta) = fs::metadata(&out_path) {
            if meta.len() > 0 {
                return Ok(out_path);
            }
        }
    }

    fs::create_dir_all(thumbs_dir).map_err(|e| e.to_string())?;

    if is_image_ext(&ext) {
        let img = image::open(file_path).map_err(|e| format!("falha ao abrir imagem: {e}"))?;
        let thumb = img.thumbnail(520, 320);
        let rgb = thumb.to_rgb8();
        let mut out_file = fs::File::create(&out_path).map_err(|e| e.to_string())?;
        let mut encoder = image::codecs::jpeg::JpegEncoder::new_with_quality(&mut out_file, 84);
        encoder
            .encode(
                rgb.as_raw(),
                rgb.width(),
                rgb.height(),
                image::ExtendedColorType::Rgb8,
            )
            .map_err(|e| format!("falha ao salvar miniatura: {e}"))?;
        return Ok(out_path);
    }

    if is_video_ext(&ext) {
        if !ffmpeg_available {
            return Err("ffmpeg indisponível no PATH".to_string());
        }
        let timestamps = ["00:02:30", "00:00:08", "00:00:02", "00:00:00"];
        for ts in timestamps {
            let mut cmd = Command::new("ffmpeg");
            cmd.args([
                "-y",
                "-ss",
                ts,
                "-i",
                &file_path.to_string_lossy(),
                "-frames:v",
                "1",
                "-vf",
                "scale=520:-2",
                "-q:v",
                "4",
                &out_path.to_string_lossy(),
            ]);
            #[cfg(target_os = "windows")]
            {
                use std::os::windows::process::CommandExt;
                cmd.creation_flags(CREATE_NO_WINDOW);
            }
            if let Ok(output) = cmd.output() {
                if output.status.success() {
                    if let Ok(meta) = fs::metadata(&out_path) {
                        if meta.len() > 256 {
                            return Ok(out_path);
                        }
                    }
                }
            }
        }
        return Err("não foi possível extrair frame do vídeo".to_string());
    }

    Err("tipo de arquivo não suporta miniatura".to_string())
}

pub fn probe_video_sync(file_path: &Path) -> Option<VideoMeta> {
    let mut cmd = Command::new("ffprobe");
    cmd.args([
        "-v",
        "quiet",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        &file_path.to_string_lossy(),
    ]);
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    let output = cmd.output().ok()?;
    if !output.status.success() {
        return None;
    }

    let json: serde_json::Value = serde_json::from_slice(&output.stdout).ok()?;

    let duration_secs = json
        .get("format")
        .and_then(|f| f.get("duration"))
        .and_then(|d| d.as_str())
        .and_then(|s| s.parse::<f64>().ok());

    let mut width = None;
    let mut height = None;
    let mut video_codec = None;
    let mut audio_codec = None;
    let mut audio_tracks = Vec::new();
    let mut subtitle_tracks = Vec::new();

    if let Some(streams) = json.get("streams").and_then(|s| s.as_array()) {
        for s in streams {
            let codec_type = s.get("codec_type").and_then(|v| v.as_str()).unwrap_or("");
            let codec_name = s
                .get("codec_name")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string();
            let lang = s
                .get("tags")
                .and_then(|t| t.get("language"))
                .and_then(|l| l.as_str())
                .unwrap_or("indef.")
                .to_uppercase();
            let title = s
                .get("tags")
                .and_then(|t| t.get("title"))
                .and_then(|t| t.as_str())
                .map(|t| t.trim().to_string())
                .filter(|t| !t.is_empty());

            match codec_type {
                "video" if video_codec.is_none() => {
                    let disp = s
                        .get("disposition")
                        .and_then(|d| d.get("attached_pic"))
                        .and_then(|v| v.as_i64())
                        .unwrap_or(0);
                    if disp == 1 {
                        continue;
                    }
                    width = s.get("width").and_then(|v| v.as_u64()).map(|v| v as u32);
                    height = s.get("height").and_then(|v| v.as_u64()).map(|v| v as u32);
                    video_codec = if codec_name.is_empty() {
                        None
                    } else {
                        Some(codec_name.to_uppercase())
                    };
                }
                "audio" => {
                    if audio_codec.is_none() && !codec_name.is_empty() {
                        audio_codec = Some(codec_name.to_uppercase());
                    }
                    let ch = s
                        .get("channels")
                        .and_then(|v| v.as_u64())
                        .map(|c| match c {
                            1 => "Mono".to_string(),
                            2 => "Stereo".to_string(),
                            6 => "5.1".to_string(),
                            8 => "7.1".to_string(),
                            n => format!("{n}ch"),
                        })
                        .unwrap_or_default();
                    let label = match title {
                        Some(t) => format!("{lang} · {} {} ({t})", codec_name.to_uppercase(), ch),
                        None => format!("{lang} · {} {}", codec_name.to_uppercase(), ch),
                    };
                    audio_tracks.push(label.trim().to_string());
                }
                "subtitle" => {
                    let label = match title {
                        Some(t) => format!("{lang} ({t})"),
                        None => format!("{lang} · {}", codec_name.to_uppercase()),
                    };
                    subtitle_tracks.push(label.trim().to_string());
                }
                _ => {}
            }
        }
    }

    Some(VideoMeta {
        duration_secs,
        width,
        height,
        video_codec,
        audio_codec,
        audio_tracks,
        subtitle_tracks,
    })
}
