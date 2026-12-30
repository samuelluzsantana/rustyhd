mod commands;
mod media_meta;
mod models;
mod state;
mod thumbs;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let runtime = state::AppRuntimeState::init();

    tauri::Builder::default()
        .manage(runtime)
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                #[cfg(target_os = "windows")]
                {
                    if window_vibrancy::apply_acrylic(&window, Some((10, 10, 14, 195))).is_err() {
                        let _ = window_vibrancy::apply_mica(&window, Some(true));
                    }
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_app_context,
            commands::list_drives,
            commands::list_directory,
            commands::get_hd_overview,
            commands::search_files,
            commands::get_thumbnail,
            commands::get_item_details,
            commands::calculate_folder_size,
            commands::calculate_hashes,
            commands::read_text_preview,
            commands::open_item,
            commands::reveal_in_explorer,
            commands::create_folder,
            commands::rename_item,
            commands::copy_or_move_items,
            commands::delete_to_trash,
            commands::set_item_tags,
            commands::toggle_pin,
            commands::reorder_pinned,
            commands::save_preferences,
            commands::set_window_backdrop,
            commands::clear_thumbnail_cache,
            commands::list_tagged_items,
            commands::get_cinema_library,
            commands::fetch_media_metadata,
            commands::search_imdb_candidates,
            commands::record_watch_event,
        ])
        .run(tauri::generate_context!())
        .expect("erro ao executar RustyHD");
}
