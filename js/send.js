import { API_BASE } from "./config.js";
import { els } from "./dom.js";
import { state } from "./state.js";
import { clearError, showConfirm, showError, showToast } from "./utils.js";

export async function fetchLiveLogs() {
  try {
    const res = await fetch(`${API_BASE}/api/kaggle/live-logs`, {
      cache: "no-store",
    });
    if (!res.ok) return;

    const data = await res.json();
    const logs = data.logs || [];
    if (!els.sendOutputLog) return;
    if (!logs.length) {
      els.sendOutputLog.value = "Waiting for first email log from database...";
      return;
    }

    els.sendOutputLog.value = logs
      .map(
        (l) =>
          `[${l.step}/${l.total}] ${l.email} - ${l.status} (${l.timestamp})`,
      )
      .join("\n");

    els.sendOutputLog.scrollTop = els.sendOutputLog.scrollHeight;
  } catch {
    // Ignore temporary network errors during polling
  }
}

export function startLiveLogPolling() {
  stopLiveLogPolling();
  fetchLiveLogs();
  state.liveLogTimer = setInterval(fetchLiveLogs, 3000);
}

export function stopLiveLogPolling() {
  if (state.liveLogTimer) {
    clearInterval(state.liveLogTimer);
    state.liveLogTimer = null;
  }
}

function setKaggleBadge(statusText) {
  if (!els.sendKaggleStatus) return;
  const s = String(statusText || "idle").toLowerCase();
  els.sendKaggleStatus.textContent = statusText || "Idle";
  els.sendKaggleStatus.className = "badge";
  if (s.includes("complete")) {
    els.sendKaggleStatus.classList.add("badge-positive");
  } else if (s.includes("running") || s.includes("queued")) {
    els.sendKaggleStatus.classList.add("badge-followup");
  } else if (s.includes("error") || s.includes("fail")) {
    els.sendKaggleStatus.classList.add("badge-rejection");
  } else {
    els.sendKaggleStatus.classList.add("badge-none");
  }
}

export async function runKaggleNotebook() {
  const confirmed = await showConfirm({
    title: "Run Kaggle Notebook",
    message:
      "Trigger the Kaggle notebook to start sending ready_professors.json?",
    confirmText: "Run",
    isDanger: false,
  });
  if (!confirmed) return;

  clearError();
  if (els.sendRunKaggleBtn) els.sendRunKaggleBtn.disabled = true;
  setKaggleBadge("Triggering...");
  try {
    const res = await fetch(`${API_BASE}/api/kaggle/run`, { method: "POST" });
    const data = await res.json();
    if (!res.ok || !data.ok)
      throw new Error(data.detail || `HTTP ${res.status}`);
    setKaggleBadge("Queued / Running");
    startLiveLogPolling();
    showToast("Kaggle notebook triggered.");
  } catch (err) {
    setKaggleBadge("Error");
    showError(`Kaggle trigger failed: ${err.message}`);
    showToast(`Kaggle trigger failed: ${err.message}`, true);
  } finally {
    if (els.sendRunKaggleBtn) els.sendRunKaggleBtn.disabled = false;
  }
}

export async function checkKaggleStatus() {
  clearError();
  try {
    const res = await fetch(`${API_BASE}/api/kaggle/status`, {
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok || !data.ok)
      throw new Error(data.detail || `HTTP ${res.status}`);
    const status = data.status || "unknown";
    setKaggleBadge(status);
    const s = String(status).toLowerCase();
    if (s.includes("complete") || s.includes("error") || s.includes("fail")) {
      stopLiveLogPolling();
      fetchLiveLogs();
    }
    showToast(`Kaggle status: ${status}`);
  } catch (err) {
    showError(`Status check failed: ${err.message}`);
    showToast(`Status check failed: ${err.message}`, true);
  }
}

export async function fetchKaggleOutput() {
  clearError();
  try {
    const res = await fetch(`${API_BASE}/api/kaggle/output`, {
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok || !data.ok)
      throw new Error(data.detail || `HTTP ${res.status}`);

    if (!els.sendOutputLog) return;
    if (data.log) {
      try {
        const parsed = JSON.parse(data.log);
        if (Array.isArray(parsed)) {
          els.sendOutputLog.value = parsed
            .filter((entry) => entry.stream_name === "stdout")
            .map((entry) => entry.data)
            .join("");
          showToast("Fetched Kaggle output.");
          return;
        }
      } catch {
        // If log is plain text instead of JSON, fall through
      }
      els.sendOutputLog.value = String(data.log);
    } else {
      els.sendOutputLog.value = JSON.stringify(data, null, 2);
    }
    showToast("Fetched Kaggle output.");
  } catch (err) {
    showError(`Output fetch failed: ${err.message}`);
    showToast(`Output fetch failed: ${err.message}`, true);
  }
}
