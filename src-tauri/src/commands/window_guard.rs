use tauri::WebviewWindow;


pub fn require_main(window: &WebviewWindow) -> Result<(), String> {
    if window.label() == "main" {
        Ok(())
    } else {
        Err("unauthorized: command not available to this window".to_string())
    }
}


pub fn require_main_or_pin(window: &WebviewWindow) -> Result<(), String> {
    let label = window.label();
    if label == "main" || label.starts_with("pin-") {
        Ok(())
    } else {
        Err("unauthorized: unknown window label".to_string())
    }
}
