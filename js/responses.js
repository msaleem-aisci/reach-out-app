import { API_BASE } from "./config.js";
import { els } from "./dom.js";
import { state } from "./state.js";
import { escapeHtml, showToast } from "./utils.js";

export function renderResponsesTable() {
  if (!els.gmailResponsesTbody) return;

  const typeVal = els.respFilterType?.value || "all";
  const savedVal = els.respFilterSaved?.value || "all";
  const daysVal = els.respFilterDays?.value || "all";

  let cutoff = null;
  if (daysVal !== "all") {
    cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - Number(daysVal));
  }

  const filtered = state.allResponses.filter((r) => {
    const rType = (r.response_type || "unclear").toLowerCase();
    if (typeVal !== "all" && rType !== typeVal) return false;
    if (savedVal === "saved" && Number(r.saved) !== 1) return false;
    if (savedVal === "unsaved" && Number(r.saved) === 1) return false;
    if (cutoff && r.response_date) {
      const d = new Date(`${r.response_date.slice(0, 10)}T00:00:00`);
      if (Number.isNaN(d.getTime()) || d < cutoff) return false;
    } else if (cutoff && !r.response_date) {
      return false;
    }
    return true;
  });

  if (els.responsesCount) {
    els.responsesCount.textContent = `Showing ${filtered.length} of ${state.allResponses.length}`;
  }

  if (!filtered.length) {
    els.gmailResponsesTbody.innerHTML =
      '<tr><td colspan="7" class="empty-cell">No matching responses found.</td></tr>';
    return;
  }

  els.gmailResponsesTbody.innerHTML = filtered
    .map((r) => {
      const isSaved = Number(r.saved) === 1;
      const badgeType = escapeHtml(r.response_type || "unclear");
      return `
        <tr>
          <td>${escapeHtml(r.name)}</td>
          <td>${escapeHtml(r.email)}</td>
          <td>${escapeHtml(r.department)}</td>
          <td>${escapeHtml(r["research areas"])}</td>
          <td>${escapeHtml(r.response_date)}</td>
          <td><span class="resp-badge resp-${badgeType}">${badgeType}</span></td>
          <td>
            <button
              class="page-btn btn-save-response ${isSaved ? "is-saved" : ""}"
              data-id="${escapeHtml(r.id)}"
              type="button"
            >
              ${isSaved ? "Saved" : "Save"}
            </button>
          </td>
        </tr>
      `;
    })
    .join("");

  els.gmailResponsesTbody
    .querySelectorAll(".btn-save-response")
    .forEach((btn) => {
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        try {
          const res = await fetch(
            `${API_BASE}/api/professors/${encodeURIComponent(btn.dataset.id)}/toggle-saved`,
            { method: "POST" },
          );
          const data = await res.json();
          if (!res.ok || !data.ok) throw new Error("Failed to update");
          const target = state.allResponses.find(
            (x) => String(x.id) === String(btn.dataset.id),
          );
          if (target) target.saved = data.saved;
          renderResponsesTable();
        } catch (err) {
          showToast(`Save failed: ${err.message}`, true);
        } finally {
          btn.disabled = false;
        }
      });
    });
}

export async function loadGmailResponses() {
  if (!els.gmailResponsesTbody) return;
  try {
    const res = await fetch(`${API_BASE}/api/gmail/responses`, {
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();
    state.allResponses = Array.isArray(rows) ? rows : [];
    renderResponsesTable();
  } catch (err) {
    els.gmailResponsesTbody.innerHTML = `<tr><td colspan="7">Error loading responses: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function startSyncPolling() {
  stopSyncPolling();
  state.syncPollTimer = setInterval(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/gmail/sync-status`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const st = await res.json();
      if (els.gmailSyncStatus) {
        els.gmailSyncStatus.textContent = `Current: ${st.current} | Total: ${st.total}`;
      }
    } catch {
      // ignore transient polling error
    }
  }, 1000);
}

function stopSyncPolling() {
  if (state.syncPollTimer) {
    clearInterval(state.syncPollTimer);
    state.syncPollTimer = null;
  }
}

export async function handleGmailSync() {
  const days = Number(els.gmailSyncDays?.value || 7);
  if (els.btnGmailSync) els.btnGmailSync.disabled = true;
  if (els.gmailSyncStatus) {
    els.gmailSyncStatus.textContent = "Current: 0 | Total: ...";
  }
  startSyncPolling();

  try {
    const res = await fetch(`${API_BASE}/api/gmail/sync?days=${days}`, {
      method: "POST",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (els.gmailSyncStatus) {
      els.gmailSyncStatus.textContent = `Current: ${data.checked} | Total: ${data.checked}`;
    }
    showToast(`Sync done | Checked: ${data.checked}, Replied: ${data.replied}`);
    await loadGmailResponses();
  } catch (err) {
    if (els.gmailSyncStatus) {
      els.gmailSyncStatus.textContent = "Sync failed";
    }
    showToast(`Sync failed: ${err.message}`, true);
  } finally {
    stopSyncPolling();
    if (els.btnGmailSync) els.btnGmailSync.disabled = false;
  }
}
