pub fn pin_title(uuid: &str) -> String {
    format!("ZPad note {}", title_token(uuid))
}

fn title_token(uuid: &str) -> String {
    let clean: String = uuid.chars().filter(|c| c.is_ascii_alphanumeric()).collect();
    let start = clean.len().saturating_sub(10);
    clean[start..].to_string()
}

#[cfg(any(target_os = "linux", test))]
#[derive(Debug, PartialEq, Eq)]
pub enum LinuxOnTop {
    Toolkit,
    KWinScript,
    PreferXWayland,
}

#[cfg(any(target_os = "linux", test))]
pub struct SessionInfo<'a> {
    pub wayland: bool,
    pub x11_display: bool,
    pub gdk_backend_set: bool,
    pub native_wayland_requested: bool,
    pub desktop: &'a str,
}

#[cfg(any(target_os = "linux", test))]
const XWAYLAND_DESKTOPS: &[&str] = &["gnome", "pantheon", "cinnamon", "x-cinnamon"];

#[cfg(any(target_os = "linux", test))]
pub fn linux_on_top(s: &SessionInfo) -> LinuxOnTop {
    if !s.wayland {
        return LinuxOnTop::Toolkit;
    }
    let desktops: Vec<String> = s
        .desktop
        .split(':')
        .map(|d| d.trim().to_ascii_lowercase())
        .collect();
    if desktops.iter().any(|d| d == "kde") {
        return LinuxOnTop::KWinScript;
    }
    if s.gdk_backend_set || s.native_wayland_requested || !s.x11_display {
        return LinuxOnTop::Toolkit;
    }
    if desktops
        .iter()
        .any(|d| XWAYLAND_DESKTOPS.contains(&d.as_str()))
    {
        return LinuxOnTop::PreferXWayland;
    }
    LinuxOnTop::Toolkit
}

#[cfg(any(target_os = "linux", test))]
pub fn kwin_script(pid: u32, token: &str, above: bool) -> String {
    let token: String = token
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .collect();
    format!(
        r#"(function () {{
  var apply = function (w) {{
    if (w && w.pid === {pid} && String(w.caption).indexOf("{token}") !== -1) w.keepAbove = {above};
  }};
  var list = typeof workspace.windowList === "function" ? workspace.windowList() : workspace.clientList();
  for (var i = 0; i < list.length; i++) apply(list[i]);
  var added = workspace.windowAdded || workspace.clientAdded;
  if (added) added.connect(apply);
}})();
"#
    )
}

#[cfg(target_os = "linux")]
mod linux {
    use super::{kwin_script, linux_on_top, title_token, LinuxOnTop, SessionInfo};
    use gio::glib;
    use gio::prelude::*;
    use std::io::Write;
    use std::sync::atomic::{AtomicU64, Ordering};
    use std::time::Duration;

    static SEQ: AtomicU64 = AtomicU64::new(0);

    fn env_set(key: &str) -> bool {
        std::env::var_os(key).is_some_and(|v| !v.is_empty())
    }

    pub fn mode() -> LinuxOnTop {
        let desktop = std::env::var("XDG_CURRENT_DESKTOP").unwrap_or_default();
        linux_on_top(&SessionInfo {
            wayland: env_set("WAYLAND_DISPLAY")
                || std::env::var("XDG_SESSION_TYPE").ok().as_deref() == Some("wayland"),
            x11_display: env_set("DISPLAY"),
            gdk_backend_set: env_set("GDK_BACKEND"),
            native_wayland_requested: std::env::var("ZPAD_NATIVE_WAYLAND").ok().as_deref()
                == Some("1"),
            desktop: &desktop,
        })
    }

    pub fn prepare_backend() {
        if mode() == LinuxOnTop::PreferXWayland {
            gdk::set_allowed_backends("x11,wayland");
        }
    }

    pub fn keep_above(uuid: &str, above: bool) {
        if mode() != LinuxOnTop::KWinScript {
            return;
        }
        let token = title_token(uuid);
        std::thread::spawn(move || {
            if let Err(e) = run_kwin_script(&token, above) {
                tracing::warn!("KWin keep-above failed: {}", e);
            }
        });
    }

    fn script_dir() -> std::path::PathBuf {
        std::env::var_os("XDG_RUNTIME_DIR")
            .filter(|v| !v.is_empty())
            .map(std::path::PathBuf::from)
            .unwrap_or_else(std::env::temp_dir)
    }

    fn call(
        conn: &gio::DBusConnection,
        path: &str,
        iface: &str,
        method: &str,
        args: Option<&glib::Variant>,
    ) -> Result<glib::Variant, String> {
        conn.call_sync(
            Some("org.kde.KWin"),
            path,
            iface,
            method,
            args,
            None,
            gio::DBusCallFlags::NONE,
            2000,
            gio::Cancellable::NONE,
        )
        .map_err(|e| e.to_string())
    }

    fn run_kwin_script(token: &str, above: bool) -> Result<(), String> {
        let conn = gio::bus_get_sync(gio::BusType::Session, gio::Cancellable::NONE)
            .map_err(|e| e.to_string())?;
        let pid = std::process::id();
        let name = format!(
            "zpad-on-top-{}-{}",
            pid,
            SEQ.fetch_add(1, Ordering::Relaxed)
        );
        let path = script_dir().join(format!("{name}.js"));
        let mut file = std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&path)
            .map_err(|e| e.to_string())?;
        file.write_all(kwin_script(pid, token, above).as_bytes())
            .map_err(|e| e.to_string())?;
        drop(file);

        let result = (|| {
            let reply = call(
                &conn,
                "/Scripting",
                "org.kde.kwin.Scripting",
                "loadScript",
                Some(&(path.to_string_lossy().as_ref(), name.as_str()).to_variant()),
            )?;
            let (id,) = reply
                .get::<(i32,)>()
                .ok_or_else(|| "unexpected loadScript reply".to_string())?;
            if id < 0 {
                return Err("KWin refused the script".to_string());
            }
            let plasma6 = format!("/Scripting/Script{id}");
            let plasma5 = format!("/{id}");
            call(&conn, &plasma6, "org.kde.kwin.Script", "run", None)
                .or_else(|_| call(&conn, &plasma5, "org.kde.kwin.Script", "run", None))?;
            std::thread::sleep(Duration::from_secs(3));
            Ok(())
        })();

        let _ = call(
            &conn,
            "/Scripting",
            "org.kde.kwin.Scripting",
            "unloadScript",
            Some(&(name.as_str(),).to_variant()),
        );
        let _ = std::fs::remove_file(&path);
        result
    }
}

#[cfg(target_os = "linux")]
pub use linux::{keep_above, prepare_backend};

#[cfg(not(target_os = "linux"))]
pub fn keep_above(_uuid: &str, _above: bool) {}

#[cfg(not(target_os = "linux"))]
pub fn prepare_backend() {}

#[cfg(test)]
mod tests {
    use super::*;

    fn info(wayland: bool, desktop: &str) -> SessionInfo<'_> {
        SessionInfo {
            wayland,
            x11_display: true,
            gdk_backend_set: false,
            native_wayland_requested: false,
            desktop,
        }
    }

    #[test]
    fn x11_sessions_use_the_toolkit() {
        assert_eq!(linux_on_top(&info(false, "GNOME")), LinuxOnTop::Toolkit);
        assert_eq!(linux_on_top(&info(false, "KDE")), LinuxOnTop::Toolkit);
    }

    #[test]
    fn kde_wayland_asks_kwin() {
        assert_eq!(linux_on_top(&info(true, "KDE")), LinuxOnTop::KWinScript);
        let mut forced = info(true, "KDE");
        forced.gdk_backend_set = true;
        assert_eq!(linux_on_top(&forced), LinuxOnTop::KWinScript);
    }

    #[test]
    fn gnome_family_on_wayland_prefers_xwayland() {
        assert_eq!(
            linux_on_top(&info(true, "ubuntu:GNOME")),
            LinuxOnTop::PreferXWayland
        );
        assert_eq!(
            linux_on_top(&info(true, "GNOME")),
            LinuxOnTop::PreferXWayland
        );
        assert_eq!(
            linux_on_top(&info(true, "Pantheon")),
            LinuxOnTop::PreferXWayland
        );
        assert_eq!(
            linux_on_top(&info(true, "X-Cinnamon")),
            LinuxOnTop::PreferXWayland
        );
    }

    #[test]
    fn user_choices_and_missing_xwayland_keep_native_wayland() {
        let mut s = info(true, "GNOME");
        s.gdk_backend_set = true;
        assert_eq!(linux_on_top(&s), LinuxOnTop::Toolkit);
        let mut s = info(true, "GNOME");
        s.native_wayland_requested = true;
        assert_eq!(linux_on_top(&s), LinuxOnTop::Toolkit);
        let mut s = info(true, "GNOME");
        s.x11_display = false;
        assert_eq!(linux_on_top(&s), LinuxOnTop::Toolkit);
    }

    #[test]
    fn tiling_compositors_are_left_alone() {
        assert_eq!(linux_on_top(&info(true, "Hyprland")), LinuxOnTop::Toolkit);
        assert_eq!(linux_on_top(&info(true, "sway")), LinuxOnTop::Toolkit);
        assert_eq!(linux_on_top(&info(true, "")), LinuxOnTop::Toolkit);
    }

    #[test]
    fn pin_titles_are_unique_per_note() {
        let a = pin_title("0193a7c2-11aa-7bcd-8e01-0a1b2c3d4e5f");
        let b = pin_title("0193a7c2-11aa-7bcd-8e01-9f8e7d6c5b4a");
        assert_ne!(a, b);
        assert!(a.starts_with("ZPad note "));
        assert!(a.ends_with("2c3d4e5f"));
    }

    #[test]
    fn kwin_script_matches_only_this_note_and_cannot_be_injected() {
        let s = kwin_script(4242, "ab\"c);evil(", true);
        assert!(s.contains("w.pid === 4242"));
        assert!(s.contains("indexOf(\"abcevil\")"));
        assert!(s.contains("w.keepAbove = true"));
        assert!(!s.contains("evil("));
        assert!(kwin_script(1, "x", false).contains("w.keepAbove = false"));
    }
}
