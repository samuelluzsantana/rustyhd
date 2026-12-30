use crate::models::{EpisodeMeta, ImdbCandidate, MediaMetadata};
use reqwest::Client;
use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

const USER_AGENT: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

pub fn strip_diacritics(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for ch in input.chars() {
        let mapped = match ch {
            'á' | 'à' | 'â' | 'ã' | 'ä' | 'å' => 'a',
            'Á' | 'À' | 'Â' | 'Ã' | 'Ä' | 'Å' => 'A',
            'é' | 'è' | 'ê' | 'ë' => 'e',
            'É' | 'È' | 'Ê' | 'Ë' => 'E',
            'í' | 'ì' | 'î' | 'ï' => 'i',
            'Í' | 'Ì' | 'Î' | 'Ï' => 'I',
            'ó' | 'ò' | 'ô' | 'õ' | 'ö' => 'o',
            'Ó' | 'Ò' | 'Ô' | 'Õ' | 'Ö' => 'O',
            'ú' | 'ù' | 'û' | 'ü' => 'u',
            'Ú' | 'Ù' | 'Û' | 'Ü' => 'U',
            'ç' => 'c',
            'Ç' => 'C',
            'ñ' => 'n',
            'Ñ' => 'N',
            other => other,
        };
        out.push(mapped);
    }
    out
}

/// Remove ruídos comuns de releases/edições mantendo o título e extraindo o ano.
pub fn clean_movie_query(filename_or_title: &str) -> (String, Option<u32>) {
    let stem = Path::new(filename_or_title)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or(filename_or_title)
        .to_string();

    let chars: Vec<char> = stem.chars().collect();
    let mut year: Option<u32> = None;
    let mut title_part = stem.clone();

    let mut i = 0;
    while i + 5 < chars.len() {
        if chars[i] == '('
            && chars[i + 1].is_ascii_digit()
            && chars[i + 2].is_ascii_digit()
            && chars[i + 3].is_ascii_digit()
            && chars[i + 4].is_ascii_digit()
            && chars[i + 5] == ')'
        {
            let y_str: String = chars[i + 1..i + 5].iter().collect();
            if let Ok(y) = y_str.parse::<u32>() {
                if (1900..=2099).contains(&y) {
                    year = Some(y);
                    let before: String = chars[..i].iter().collect();
                    let after: String = chars[i + 6..].iter().collect();
                    title_part = format!("{} {}", before.trim(), after.trim());
                    break;
                }
            }
        }
        i += 1;
    }

    let noise_phrases = [
        "- director's cut",
        "director's cut",
        "directors cut",
        "extended cut",
        "extended edition",
        "unrated",
        "remastered",
        "1080p",
        "2160p",
        "720p",
        "4k",
        "bluray",
        "blu-ray",
        "web-dl",
        "webrip",
        "x264",
        "x265",
        "hevc",
        "hdr",
        "dual",
        "dublado",
        "legendado",
    ];

    let mut cleaned = title_part.replace('_', " ").replace('.', " ");
    let lower = cleaned.to_ascii_lowercase();
    for phrase in noise_phrases {
        if let Some(pos) = lower.find(phrase) {
            let mut end = pos + phrase.len();
            if end > cleaned.len() {
                end = cleaned.len();
            }
            // Só remove se for substring clara
            if cleaned.is_char_boundary(pos) && cleaned.is_char_boundary(end) {
                cleaned = format!("{}{}", &cleaned[..pos], &cleaned[end..]);
                break;
            }
        }
    }

    let collapsed: String = cleaned
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .trim_matches(|c: char| c == '-' || c == ' ')
        .to_string();

    let final_title = if collapsed.is_empty() { stem } else { collapsed };
    (final_title, year)
}

/// Remove sufixos de temporada de pastas de série:
/// "The Sopranos - S01" -> "The Sopranos"
pub fn clean_series_name(folder_name: &str) -> String {
    let raw = folder_name.replace('_', " ").trim().to_string();
    let lower = raw.to_ascii_lowercase();

    let markers = [" - s", " - season", " season ", " temporada ", " - t", " (s", " (t"];
    for marker in markers {
        if let Some(pos) = lower.find(marker) {
            let after = &lower[pos + marker.len()..];
            if after.chars().next().is_some_and(|c| c.is_ascii_digit()) {
                let prefix = raw[..pos].trim_matches(|c: char| c == '-' || c == ' ');
                if !prefix.is_empty() {
                    return prefix.to_string();
                }
            }
        }
    }

    // Caso termine com " S01"
    let parts: Vec<&str> = raw.split_whitespace().collect();
    if parts.len() >= 2 {
        let last = parts.last().unwrap().to_ascii_lowercase();
        if last.len() >= 2
            && (last.starts_with('s') || last.starts_with('t'))
            && last[1..].chars().all(|c| c.is_ascii_digit())
        {
            return parts[..parts.len() - 1]
                .join(" ")
                .trim_matches(|c: char| c == '-' || c == ' ')
                .to_string();
        }
    }

    raw
}

/// Extrai (season, episode) de nomes como "S01E05", "s1e2", "1x02".
pub fn parse_season_episode(filename: &str) -> Option<(u32, u32)> {
    let bytes = filename.as_bytes();
    let len = bytes.len();

    // SxxEyy (1..=3 digits)
    for i in 0..len {
        if bytes[i] == b's' || bytes[i] == b'S' {
            let mut j = i + 1;
            while j < len && bytes[j].is_ascii_digit() {
                j += 1;
            }
            if j > i + 1 && j - (i + 1) <= 2 && j < len && (bytes[j] == b'e' || bytes[j] == b'E') {
                let mut k = j + 1;
                while k < len && bytes[k].is_ascii_digit() {
                    k += 1;
                }
                if k > j + 1 && k - (j + 1) <= 3 {
                    let s = std::str::from_utf8(&bytes[i + 1..j]).ok()?.parse::<u32>().ok()?;
                    let e = std::str::from_utf8(&bytes[j + 1..k]).ok()?.parse::<u32>().ok()?;
                    if s > 0 && e > 0 {
                        return Some((s, e));
                    }
                }
            }
        }
    }

    // 1x02
    for i in 0..len {
        if bytes[i] == b'x' || bytes[i] == b'X' {
            let mut start = i;
            while start > 0 && bytes[start - 1].is_ascii_digit() {
                start -= 1;
            }
            let mut end = i + 1;
            while end < len && bytes[end].is_ascii_digit() {
                end += 1;
            }
            if i > start && i - start <= 2 && end > i + 1 && end - (i + 1) <= 3 {
                let s = std::str::from_utf8(&bytes[start..i]).ok()?.parse::<u32>().ok()?;
                let e = std::str::from_utf8(&bytes[i + 1..end]).ok()?.parse::<u32>().ok()?;
                if s > 0 && e > 0 {
                    return Some((s, e));
                }
            }
        }
    }

    None
}

pub fn score_imdb_candidate(
    cand: &ImdbCandidate,
    query_title: &str,
    target_year: Option<u32>,
    media_type: &str,
) -> i32 {
    let mut score = 0i32;
    let qid = cand.qid.as_deref().unwrap_or("");
    let is_series_req = media_type == "series";

    if is_series_req {
        if qid == "tvSeries" || qid == "tvMiniSeries" {
            score += 45;
        } else if qid == "movie" || qid == "tvMovie" {
            score -= 20;
        }
    } else if qid == "movie" || qid == "tvMovie" {
        score += 45;
    } else if qid == "tvSeries" || qid == "tvMiniSeries" {
        score -= 20;
    } else if qid == "video" || qid == "short" {
        score -= 10;
    }

    if let (Some(ty), Some(cy)) = (target_year, cand.year) {
        let diff = (ty as i32 - cy as i32).abs();
        if diff == 0 {
            score += 35;
        } else if diff == 1 {
            score += 18;
        } else if diff <= 3 {
            score += 4;
        } else {
            score -= 12;
        }
    }

    let q_norm = strip_diacritics(query_title).to_ascii_lowercase();
    let c_norm = strip_diacritics(&cand.title).to_ascii_lowercase();
    if c_norm == q_norm {
        score += 25;
    } else if q_norm.contains(&c_norm) || c_norm.contains(&q_norm) {
        score += 12;
    }

    score
}

pub async fn search_imdb_raw(client: &Client, query: &str) -> Result<Vec<ImdbCandidate>, String> {
    let clean = strip_diacritics(query.trim());
    if clean.is_empty() {
        return Ok(Vec::new());
    }
    let encoded = urlencoding::encode(&clean);
    let url = format!("https://v3.sg.media-imdb.com/suggestion/x/{encoded}.json");

    let resp = client
        .get(&url)
        .header("User-Agent", USER_AGENT)
        .send()
        .await
        .map_err(|e| format!("Falha ao consultar IMDb: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("IMDb retornou HTTP {}", resp.status()));
    }

    let json: Value = resp
        .json()
        .await
        .map_err(|e| format!("Resposta inválida do IMDb: {e}"))?;

    let mut out = Vec::new();
    if let Some(items) = json.get("d").and_then(|v| v.as_array()) {
        for item in items {
            let Some(id) = item.get("id").and_then(|v| v.as_str()) else {
                continue;
            };
            if !id.starts_with("tt") {
                continue;
            }
            let title = item
                .get("l")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string();
            if title.is_empty() {
                continue;
            }
            let year = item
                .get("y")
                .and_then(|v| v.as_u64())
                .map(|v| v as u32);
            let qid = item
                .get("qid")
                .and_then(|v| v.as_str())
                .map(|s| s.to_string());
            let poster_url = item
                .get("i")
                .and_then(|i| i.get("imageUrl"))
                .and_then(|u| u.as_str())
                .map(|s| s.to_string());
            let stars = item
                .get("s")
                .and_then(|v| v.as_str())
                .map(|s| s.to_string());

            out.push(ImdbCandidate {
                imdb_id: id.to_string(),
                title,
                year,
                qid,
                poster_url,
                stars,
            });
        }
    }

    Ok(out)
}

async fn find_best_imdb_match(
    client: &Client,
    local_title: &str,
    year: Option<u32>,
    media_type: &str,
) -> Result<ImdbCandidate, String> {
    let mut queries = Vec::new();
    if let Some(y) = year {
        queries.push(format!("{local_title} {y}"));
    }
    queries.push(local_title.to_string());
    if let Some((before_dash, _)) = local_title.split_once(" - ") {
        let short = before_dash.trim();
        if short.len() >= 2 {
            if let Some(y) = year {
                queries.push(format!("{short} {y}"));
            }
            queries.push(short.to_string());
        }
    }

    let mut best: Option<(i32, ImdbCandidate)> = None;
    for q in queries {
        if let Ok(cands) = search_imdb_raw(client, &q).await {
            for c in cands {
                let sc = score_imdb_candidate(&c, local_title, year, media_type);
                match &best {
                    Some((best_sc, _)) if sc <= *best_sc => {}
                    _ => best = Some((sc, c)),
                }
            }
            if let Some((best_sc, _)) = &best {
                if *best_sc >= 75 {
                    break;
                }
            }
        }
    }

    best.map(|(_, c)| c)
        .ok_or_else(|| format!("Não encontrado no IMDb: {local_title}"))
}

fn value_string_vec(v: Option<&Value>) -> Vec<String> {
    v.and_then(|x| x.as_array())
        .map(|arr| {
            arr.iter()
                .filter_map(|e| e.as_str().map(|s| s.trim().to_string()))
                .filter(|s| !s.is_empty())
                .collect()
        })
        .unwrap_or_default()
}

fn value_opt_string(v: Option<&Value>) -> Option<String> {
    match v {
        Some(Value::String(s)) => {
            let t = s.trim();
            if t.is_empty() {
                None
            } else {
                Some(t.to_string())
            }
        }
        Some(Value::Number(n)) => Some(n.to_string()),
        _ => None,
    }
}

async fn download_image_cached(
    client: &Client,
    asset_dir: &Path,
    stem: &str,
    urls: &[String],
    prefer_png: bool,
) -> Option<String> {
    let _ = fs::create_dir_all(asset_dir);

    for url in urls {
        if url.trim().is_empty() {
            continue;
        }
        let Ok(resp) = client
            .get(url)
            .header("User-Agent", USER_AGENT)
            .send()
            .await
        else {
            continue;
        };
        if !resp.status().is_success() {
            continue;
        }
        let ct = resp
            .headers()
            .get("content-type")
            .and_then(|v| v.to_str().ok())
            .unwrap_or("")
            .to_ascii_lowercase();
        if !ct.starts_with("image/") {
            continue;
        }
        let Ok(bytes) = resp.bytes().await else {
            continue;
        };
        if bytes.len() < 256 {
            continue;
        }

        let ext = if prefer_png || ct.contains("png") {
            "png"
        } else if ct.contains("webp") {
            "webp"
        } else {
            "jpg"
        };
        let dest: PathBuf = asset_dir.join(format!("{stem}.{ext}"));
        if fs::write(&dest, &bytes).is_ok() {
            return Some(dest.to_string_lossy().to_string());
        }
    }

    None
}

pub fn translate_genre_ptbr(genre: &str) -> String {
    let key = genre.trim().to_ascii_lowercase();
    let translated = match key.as_str() {
        "action" => "Ação",
        "adventure" => "Aventura",
        "animation" => "Animação",
        "biography" => "Biografia",
        "comedy" => "Comédia",
        "crime" => "Crime",
        "documentary" => "Documentário",
        "drama" => "Drama",
        "family" => "Família",
        "fantasy" => "Fantasia",
        "film-noir" | "film noir" => "Film Noir",
        "history" => "História",
        "horror" => "Terror",
        "music" => "Música",
        "musical" => "Musical",
        "mystery" => "Mistério",
        "romance" => "Romance",
        "sci-fi" | "science fiction" => "Ficção Científica",
        "short" => "Curta",
        "sport" | "sports" => "Esporte",
        "thriller" => "Suspense",
        "war" => "Guerra",
        "western" => "Faroeste",
        "reality-tv" => "Reality TV",
        "talk-show" => "Talk Show",
        "game-show" => "Game Show",
        "news" => "Notícias",
        _ => genre.trim(),
    };
    translated.to_string()
}

pub const PTBR_LANG_TAG: &str = "pt-BR-v2";

async fn translate_via_google(client: &Client, text: &str) -> Option<String> {
    let encoded = urlencoding::encode(text);
    let url = format!(
        "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=pt-BR&dt=t&q={encoded}"
    );
    let resp = client
        .get(&url)
        .header("User-Agent", USER_AGENT)
        .header("Accept", "application/json,text/plain,*/*")
        .send()
        .await
        .ok()?;
    if !resp.status().is_success() {
        return None;
    }
    let body = resp.text().await.ok()?;
    let json: Value = serde_json::from_str(&body).ok()?;
    let segments = json.get(0)?.as_array()?;
    let mut out = String::new();
    for seg in segments {
        if let Some(piece) = seg.get(0).and_then(|v| v.as_str()) {
            out.push_str(piece);
        }
    }
    let final_str = out.trim();
    if final_str.is_empty() {
        None
    } else {
        Some(final_str.to_string())
    }
}

async fn translate_via_mymemory(client: &Client, text: &str) -> Option<String> {
    let slice: String = text.chars().take(480).collect();
    let encoded = urlencoding::encode(&slice);
    let url = format!(
        "https://api.mymemory.translated.net/get?q={encoded}&langpair=en|pt-BR"
    );
    let resp = client
        .get(&url)
        .header("User-Agent", USER_AGENT)
        .send()
        .await
        .ok()?;
    if !resp.status().is_success() {
        return None;
    }
    let body = resp.text().await.ok()?;
    let json: Value = serde_json::from_str(&body).ok()?;
    let txt = json
        .get("responseData")
        .and_then(|d| d.get("translatedText"))
        .and_then(|v| v.as_str())?
        .trim();
    if txt.is_empty() || txt.to_ascii_uppercase().contains("MYMEMORY WARNING") {
        return None;
    }
    Some(txt.to_string())
}

pub async fn translate_text_ptbr(client: &Client, text: &str) -> Option<String> {
    let trimmed = text.trim();
    if trimmed.is_empty() {
        return None;
    }

    if let Some(pt) = translate_via_google(client, trimmed).await {
        if pt.to_ascii_lowercase() != trimmed.to_ascii_lowercase() {
            return Some(pt);
        }
    }

    if let Some(pt) = translate_via_mymemory(client, trimmed).await {
        if pt.to_ascii_lowercase() != trimmed.to_ascii_lowercase() {
            return Some(pt);
        }
    }

    None
}

pub async fn translate_batch_ptbr(client: &Client, texts: &[String]) -> Vec<Option<String>> {
    if texts.is_empty() {
        return Vec::new();
    }
    let sep = "\n<<<EP>>>\n";
    let mut results: Vec<Option<String>> = vec![None; texts.len()];

    for (chunk_idx, chunk) in texts.chunks(8).enumerate() {
        let base = chunk_idx * 8;
        let joined = chunk.join(sep);
        if let Some(translated) = translate_text_ptbr(client, &joined).await {
            let parts: Vec<&str> = translated.split("<<<EP>>>").collect();
            if parts.len() == chunk.len() {
                for (i, part) in parts.iter().enumerate() {
                    let clean = part.trim();
                    if !clean.is_empty() {
                        results[base + i] = Some(clean.to_string());
                    }
                }
                continue;
            }
        }
        // Fallback individual se o separador for alterado
        for (i, text) in chunk.iter().enumerate() {
            results[base + i] = translate_text_ptbr(client, text).await;
        }
    }
    results
}

fn known_franchise(title: &str) -> Option<(String, String)> {
    let lower = strip_diacritics(title).to_ascii_lowercase();
    let rules: &[(&[&str], &str, &str)] = &[
        (&["007", "james bond"], "007", "007 · James Bond"),
        (&["harry potter"], "harry-potter", "Harry Potter"),
        (&["senhor dos aneis", "lord of the rings"], "lotr", "O Senhor dos Anéis"),
        (&["o hobbit", "the hobbit"], "hobbit", "O Hobbit"),
        (&["star wars", "guerra nas estrelas"], "star-wars", "Star Wars"),
        (&["matrix"], "matrix", "Matrix"),
        (&["blade runner"], "blade-runner", "Blade Runner"),
        (&["blade"], "blade", "Blade"),
        (&["john wick"], "john-wick", "John Wick"),
        (&["duna", "dune"], "dune", "Duna"),
        (&["missao impossivel", "mission impossible", "mission: impossible"], "mission-impossible", "Missão: Impossível"),
        (&["velozes e furiosos", "fast & furious", "fast and furious"], "fast-furious", "Velozes & Furiosos"),
        (&["batman", "cavaleiro das trevas", "dark knight"], "batman", "Batman"),
        (&["homem-aranha", "homem aranha", "spider-man", "spider man"], "spider-man", "Homem-Aranha"),
        (&["vingadores", "avengers"], "avengers", "Vingadores"),
        (&["indiana jones"], "indiana-jones", "Indiana Jones"),
        (&["jurassic"], "jurassic", "Jurassic"),
        (&["alien"], "alien", "Alien"),
        (&["exterminador do futuro", "terminator"], "terminator", "O Exterminador do Futuro"),
        (&["rocky"], "rocky", "Rocky"),
        (&["poderoso chefao", "godfather"], "godfather", "O Poderoso Chefão"),
        (&["de volta para o futuro", "back to the future"], "back-to-the-future", "De Volta para o Futuro"),
        (&["toy story"], "toy-story", "Toy Story"),
        (&["shrek"], "shrek", "Shrek"),
        (&["mad max"], "mad-max", "Mad Max"),
        (&["piratas do caribe", "pirates of the caribbean"], "pirates", "Piratas do Caribe"),
        (&["jogos vorazes", "hunger games"], "hunger-games", "Jogos Vorazes"),
        (&["kill bill"], "kill-bill", "Kill Bill"),
        (&["panico", "scream"], "scream", "Pânico"),
        (&["invocacao do mal", "the conjuring"], "conjuring", "Invocação do Mal"),
        (&["planeta dos macacos", "planet of the apes"], "apes", "Planeta dos Macacos"),
    ];

    for (keywords, id, display) in rules {
        for kw in *keywords {
            if lower.starts_with(kw) {
                let next_ch = lower[kw.len()..].chars().next();
                if next_ch.is_none()
                    || matches!(next_ch, Some(' ' | '-' | ':' | '.' | ',' | '('))
                {
                    return Some((id.to_string(), display.to_string()));
                }
            }
        }
    }
    None
}

/// Detecta coleção/saga de um filme.
/// Retorna (collection_id, display_name, from_subfolder).
pub fn detect_movie_collection(
    path: &Path,
    hd_root: &Path,
    local_title: &str,
) -> Option<(String, String, bool)> {
    // 1. Subpasta explícita dentro de Filmes\ (ex.: H:\Filmes\007\Skyfall (2012).mkv)
    if let Ok(rel) = path.strip_prefix(hd_root) {
        let comps: Vec<String> = rel
            .components()
            .map(|c| c.as_os_str().to_string_lossy().to_string())
            .collect();
        if comps.len() >= 3 {
            let top = comps[0].to_ascii_lowercase();
            if top == "filmes" || top == "movies" {
                let sub = comps[1].trim();
                if !sub.is_empty() {
                    if let Some((id, name)) = known_franchise(sub) {
                        return Some((id, name, true));
                    }
                    let id = strip_diacritics(sub)
                        .to_ascii_lowercase()
                        .replace(' ', "-");
                    return Some((id, sub.to_string(), true));
                }
            }
        }
    }

    // 2. Franquias conhecidas no título
    if let Some((id, name)) = known_franchise(local_title) {
        return Some((id, name, false));
    }

    // 3. Prefixo compartilhado antes de " - " ou ": " (2+ filmes com mesmo prefixo serão agrupados)
    for sep in [" - ", ": "] {
        if let Some((prefix, _)) = local_title.split_once(sep) {
            let clean = prefix.trim();
            if clean.len() >= 3 && !clean.eq_ignore_ascii_case("the") {
                let id = format!(
                    "prefix:{}",
                    strip_diacritics(clean).to_ascii_lowercase()
                );
                return Some((id, clean.to_string(), false));
            }
        }
    }

    None
}

pub async fn translate_cached_metadata(
    client: &Client,
    mut meta: MediaMetadata,
    local_seasons: Option<&[u32]>,
) -> MediaMetadata {
    meta.genres = meta
        .genres
        .into_iter()
        .map(|g| translate_genre_ptbr(&g))
        .collect();

    let mut desc_translated_ok = true;
    if let Some(ref desc) = meta.description {
        if !desc.trim().is_empty() {
            match translate_text_ptbr(client, desc).await {
                Some(pt) => meta.description = Some(pt),
                None => desc_translated_ok = false,
            }
        }
    }

    if meta.media_type == "series" && !meta.episodes.is_empty() {
        let indices: Vec<usize> = meta
            .episodes
            .iter()
            .enumerate()
            .filter(|(_, ep)| {
                let has_text = ep
                    .overview
                    .as_deref()
                    .is_some_and(|t| !t.trim().is_empty());
                if !has_text {
                    return false;
                }
                match local_seasons {
                    Some(seasons) if !seasons.is_empty() => seasons.contains(&ep.season),
                    _ => ep.season == 1,
                }
            })
            .take(32)
            .map(|(idx, _)| idx)
            .collect();

        if !indices.is_empty() {
            let originals: Vec<String> = indices
                .iter()
                .map(|&idx| meta.episodes[idx].overview.clone().unwrap_or_default())
                .collect();
            let translated = translate_batch_ptbr(client, &originals).await;
            for (idx, pt_opt) in indices.into_iter().zip(translated) {
                if let Some(pt) = pt_opt {
                    meta.episodes[idx].overview = Some(pt);
                }
            }
        }
    }

    if desc_translated_ok {
        meta.lang = Some(PTBR_LANG_TAG.to_string());
    } else {
        meta.lang = None;
    }
    meta
}

pub async fn fetch_and_cache_metadata(
    client: &Client,
    media_cache_dir: &Path,
    item_key: &str,
    local_title: &str,
    year_opt: Option<u32>,
    media_type: &str,
    imdb_id_override: Option<&str>,
    local_seasons: Option<&[u32]>,
) -> Result<MediaMetadata, String> {
    let matched_cand = if let Some(override_id) = imdb_id_override {
        let clean_id = override_id.trim();
        if !clean_id.starts_with("tt") {
            return Err("IMDb ID inválido (deve começar com 'tt')".to_string());
        }
        ImdbCandidate {
            imdb_id: clean_id.to_string(),
            title: local_title.to_string(),
            year: year_opt,
            qid: None,
            poster_url: None,
            stars: None,
        }
    } else {
        find_best_imdb_match(client, local_title, year_opt, media_type).await?
    };

    let imdb_id = matched_cand.imdb_id.clone();
    let cinemeta_type = if media_type == "series" {
        "series"
    } else {
        "movie"
    };
    let cinemeta_url = format!("https://v3-cinemeta.strem.io/meta/{cinemeta_type}/{imdb_id}.json");

    let meta_json: Option<Value> = match client
        .get(&cinemeta_url)
        .header("User-Agent", USER_AGENT)
        .send()
        .await
    {
        Ok(resp) if resp.status().is_success() => resp
            .json::<Value>()
            .await
            .ok()
            .and_then(|root| root.get("meta").cloned()),
        _ => None,
    };

    let title = meta_json
        .as_ref()
        .and_then(|m| value_opt_string(m.get("name")))
        .unwrap_or_else(|| matched_cand.title.clone());

    let year = meta_json
        .as_ref()
        .and_then(|m| value_opt_string(m.get("year")))
        .or_else(|| year_opt.map(|y| y.to_string()))
        .or_else(|| matched_cand.year.map(|y| y.to_string()));

    let release_info = meta_json
        .as_ref()
        .and_then(|m| value_opt_string(m.get("releaseInfo")));
    let imdb_rating = meta_json
        .as_ref()
        .and_then(|m| value_opt_string(m.get("imdbRating")));
    let runtime = meta_json
        .as_ref()
        .and_then(|m| value_opt_string(m.get("runtime")));
    let description = meta_json
        .as_ref()
        .and_then(|m| value_opt_string(m.get("description")));
    let genres = meta_json
        .as_ref()
        .map(|m| value_string_vec(m.get("genres")))
        .unwrap_or_default();
    let director = meta_json
        .as_ref()
        .map(|m| value_string_vec(m.get("director")))
        .unwrap_or_default();
    let cast = meta_json
        .as_ref()
        .map(|m| value_string_vec(m.get("cast")))
        .unwrap_or_default();

    let mut episodes = Vec::new();
    if media_type == "series" {
        if let Some(videos) = meta_json
            .as_ref()
            .and_then(|m| m.get("videos"))
            .and_then(|v| v.as_array())
        {
            for v in videos {
                let season = v
                    .get("season")
                    .and_then(|x| x.as_u64())
                    .unwrap_or(0) as u32;
                let episode = v
                    .get("episode")
                    .or_else(|| v.get("number"))
                    .and_then(|x| x.as_u64())
                    .unwrap_or(0) as u32;
                if episode == 0 {
                    continue;
                }
                let ep_name = value_opt_string(v.get("name"))
                    .or_else(|| value_opt_string(v.get("title")))
                    .unwrap_or_else(|| format!("Episódio {episode}"));
                episodes.push(EpisodeMeta {
                    season,
                    episode,
                    name: ep_name,
                    overview: value_opt_string(v.get("overview")),
                    released: value_opt_string(v.get("released")),
                    thumbnail_url: value_opt_string(v.get("thumbnail")),
                });
            }
        }
    }

    let asset_dir = media_cache_dir.join("assets").join(&imdb_id);

    let mut poster_urls = vec![
        format!("https://images.metahub.space/poster/medium/{imdb_id}/img"),
        format!("https://live.metahub.space/poster/medium/{imdb_id}/img"),
    ];
    if let Some(p) = meta_json.as_ref().and_then(|m| value_opt_string(m.get("poster"))) {
        poster_urls.push(p);
    }
    if let Some(p) = matched_cand.poster_url {
        poster_urls.push(p);
    }

    let mut bg_urls = vec![
        format!("https://images.metahub.space/background/medium/{imdb_id}/img"),
        format!("https://live.metahub.space/background/medium/{imdb_id}/img"),
    ];
    if let Some(b) = meta_json
        .as_ref()
        .and_then(|m| value_opt_string(m.get("background")))
    {
        bg_urls.push(b);
    }

    let mut logo_urls = vec![
        format!("https://images.metahub.space/logo/medium/{imdb_id}/img"),
        format!("https://live.metahub.space/logo/medium/{imdb_id}/img"),
    ];
    if let Some(l) = meta_json.as_ref().and_then(|m| value_opt_string(m.get("logo"))) {
        logo_urls.push(l);
    }

    let (poster_path, background_path, logo_path) = tokio::join!(
        download_image_cached(client, &asset_dir, "poster", &poster_urls, false),
        download_image_cached(client, &asset_dir, "background", &bg_urls, false),
        download_image_cached(client, &asset_dir, "logo", &logo_urls, true),
    );

    let meta = MediaMetadata {
        item_key: item_key.to_string(),
        imdb_id,
        media_type: media_type.to_string(),
        title,
        local_title: local_title.to_string(),
        year,
        release_info,
        imdb_rating,
        runtime,
        genres,
        director,
        cast,
        description,
        poster_path,
        background_path,
        logo_path,
        episodes,
        lang: None,
        fetched_at_ms: now_ms(),
    };

    Ok(translate_cached_metadata(client, meta, local_seasons).await)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_strip_diacritics_and_clean_movie_query() {
        assert_eq!(
            strip_diacritics("O Fabuloso Destino de Amélie Poulain"),
            "O Fabuloso Destino de Amelie Poulain"
        );
        assert_eq!(
            clean_movie_query("O Fabuloso Destino de Amélie Poulain (2001).mkv"),
            ("O Fabuloso Destino de Amélie Poulain".to_string(), Some(2001))
        );
        assert_eq!(
            clean_movie_query("Zodiac (2007) - Director's Cut.mkv"),
            ("Zodiac".to_string(), Some(2007))
        );
        assert_eq!(
            clean_movie_query("Blade - O Caçador de Vampiros (1998).mkv"),
            ("Blade - O Caçador de Vampiros".to_string(), Some(1998))
        );
    }

    #[test]
    fn test_clean_series_name_and_parse_episode() {
        assert_eq!(clean_series_name("The Sopranos - S01"), "The Sopranos");
        assert_eq!(clean_series_name("Breaking Bad Season 2"), "Breaking Bad");
        assert_eq!(clean_series_name("Lost (T01)"), "Lost");
        assert_eq!(clean_series_name("Succession S04"), "Succession");
        assert_eq!(
            parse_season_episode("The Sopranos - S01E05.mp4"),
            Some((1, 5))
        );
        assert_eq!(parse_season_episode("show.2x12.mkv"), Some((2, 12)));
    }

    #[test]
    fn test_translate_genre_ptbr() {
        assert_eq!(translate_genre_ptbr("Action"), "Ação");
        assert_eq!(translate_genre_ptbr("Sci-Fi"), "Ficção Científica");
        assert_eq!(translate_genre_ptbr("Thriller"), "Suspense");
        assert_eq!(translate_genre_ptbr("Animation"), "Animação");
        assert_eq!(translate_genre_ptbr("Drama"), "Drama");
    }

    #[test]
    fn test_detect_movie_collection_007_and_subfolders() {
        let root = Path::new(r"H:\");
        let r1 = detect_movie_collection(
            Path::new(r"H:\Filmes\007 - Quantum of Solace (2008).mkv"),
            root,
            "007 - Quantum of Solace",
        );
        let r2 = detect_movie_collection(
            Path::new(r"H:\Filmes\007 - Casino Royale (2006).mkv"),
            root,
            "007 - Casino Royale",
        );
        assert_eq!(r1.as_ref().map(|x| x.0.as_str()), Some("007"));
        assert_eq!(r1.as_ref().map(|x| x.1.as_str()), Some("007 · James Bond"));
        assert_eq!(r1.as_ref().map(|x| x.0.as_str()), r2.as_ref().map(|x| x.0.as_str()));

        let sub = detect_movie_collection(
            Path::new(r"H:\Filmes\Trilogia Dolar\Por um Punhado de Dolares (1964).mkv"),
            root,
            "Por um Punhado de Dolares",
        );
        assert_eq!(sub.as_ref().map(|x| x.1.as_str()), Some("Trilogia Dolar"));
        assert_eq!(sub.as_ref().map(|x| x.2), Some(true));
    }

    #[tokio::test]
    #[ignore]
    async fn test_translate_live_ptbr() {
        let client = Client::builder()
            .timeout(std::time::Duration::from_secs(12))
            .build()
            .unwrap();
        let src = "After enduring years of malfunctioning products, Wile E. Coyote teams up with a local personal injury attorney.";
        let res = translate_text_ptbr(&client, src).await;
        println!("LIVE TRANSLATION RESULT: {:?}", res);
        let pt = res.expect("translation should succeed");
        assert_ne!(pt.to_ascii_lowercase(), src.to_ascii_lowercase());
    }

    #[test]
    fn test_score_imdb_candidate_prefers_type_and_year() {
        let movie = ImdbCandidate {
            imdb_id: "tt4772188".to_string(),
            title: "Flow".to_string(),
            year: Some(2024),
            qid: Some("movie".to_string()),
            poster_url: None,
            stars: None,
        };
        let series = ImdbCandidate {
            imdb_id: "tt26996964".to_string(),
            title: "Flow".to_string(),
            year: Some(2024),
            qid: Some("tvMiniSeries".to_string()),
            poster_url: None,
            stars: None,
        };
        assert!(
            score_imdb_candidate(&movie, "Flow", Some(2024), "movie")
                > score_imdb_candidate(&series, "Flow", Some(2024), "movie")
        );
        assert!(
            score_imdb_candidate(&series, "Flow", Some(2024), "series")
                > score_imdb_candidate(&movie, "Flow", Some(2024), "series")
        );
    }
}
