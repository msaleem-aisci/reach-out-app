// For local testing use http://127.0.0.1:8000
// For Render deployment change to https://outeach.onrender.com (no trailing slash)
export const API_BASE = "https://outeach.onrender.com";
export const DEFAULT_JSON_URL = `${API_BASE}/api/db`;
export const RAW_PROF_URL = `${API_BASE}/api/raw`;
export const PAGE_SIZE = 100;

export const PAGE_TO_HASH = {
  home: "#home",
  raw: "#raw_professors",
  extract: "#extract_professors",
  send: "#send",
  followup: "#followup",
  responses: "#responses",
};
