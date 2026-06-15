use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::time::Instant;
use std::path::PathBuf;
use dashmap::DashMap;
use rusqlite::Connection;

pub struct SuppressionEntry {
    pub until: Instant,
}

#[derive(Clone)]
#[allow(dead_code)]
pub struct ShadowEntry {
    pub content: String,
    pub origin_path: Option<String>,
    pub encoding: String,
    pub eol: String,
}

pub struct AppState {
    pub suppressions: Arc<DashMap<PathBuf, SuppressionEntry>>,
    pub db: Arc<Mutex<Option<Connection>>>,


    pub shadow_map: Arc<Mutex<HashMap<String, ShadowEntry>>>,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            suppressions: Arc::new(DashMap::new()),
            db: Arc::new(Mutex::new(None)),
            shadow_map: Arc::new(Mutex::new(HashMap::new())),
        }
    }
}
