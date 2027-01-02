import { API_BASE } from "./config.js";
import { els } from "./dom.js";
import { state } from "./state.js";
import { escapeHtml } from "./utils.js";

function renderFollowupTable(rows) {
  if (!els.followupTableBody) return;

  if (!Array.isArray(rows) || rows.length === 0) {
    els.followupTableBody.innerHTML =
      '<tr><td colspan="7" class="empty-cell">No follow-ups in queue yet.</td></tr>';
    return;
  }

  els.followupTableBody.innerHTML = rows
    .map(
      (r, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${escapeHtml(r["Name"] || r["last name"] || "")}</td>
        <td>${escapeHtml(r["Email"] || "")}</td>
        <td>${escapeHtml(r["department"] || "")}</td>
        <td>${escapeHtml(r["research areas"] || "")}</td>
        <td>Body ${escapeHtml(r["body"] || 1)}</td>
        <td>${escapeHtml(r["subject"] || "")}</td>
      </tr>`,
    )
    .join("");
}

export async function loadFollowupQueue() {
  try {
    const [queueRes, countRes] = await Promise.all([
      fetch(`${API_BASE}/api/followup`, { cache: "no-store" }),
      fetch(`${API_BASE}/api/followup/eligible-count`, { cache: "no-store" }),
    ]);

    if (!queueRes.ok) throw new Error(`HTTP ${queueRes.status}`);
    const rows = await queueRes.json();
    state.followupQueue = Array.isArray(rows) ? rows : [];
    renderFollowupTable(state.followupQueue);

    let eligibleCount = 0;
    if (countRes.ok) {
      const countData = await countRes.json();
      eligibleCount = countData.eligible ?? 0;
    }

    if (els.followupAvailableCount) {
      els.followupAvailableCount.textContent = String(eligibleCount);
    }
    if (els.kpiFollowupsAvailable) {
      els.kpiFollowupsAvailable.textContent = String(eligibleCount);
    }

    return state.followupQueue;
  } catch {
    state.followupQueue = [];
    if (els.followupAvailableCount) {
      els.followupAvailableCount.textContent = "0";
    }
    if (els.kpiFollowupsAvailable) {
      els.kpiFollowupsAvailable.textContent = "0";
    }
    renderFollowupTable([]);
    return [];
  }
}

export async function handleExtractFollowup() {
  if (!els.btnExtractFollowup) return;

  els.btnExtractFollowup.disabled = true;
  if (els.followupStatus) {
    els.followupStatus.textContent =
      "Extracting eligible professors (7+ days, no response)...";
  }

  try {
    const res = await fetch(`${API_BASE}/api/followup/extract`, {
      method: "POST",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (els.followupStatus) {
      els.followupStatus.textContent =
        `Matched: ${data.matched} | Inserted: ${data.inserted} | ` +
        `Skipped duplicates: ${data.skipped_duplicates} | Total in queue: ${data.queue_total}`;
    }

    await loadFollowupQueue();
  } catch (err) {
    if (els.followupStatus) {
      els.followupStatus.textContent = `Error extracting follow-ups: ${err.message}`;
    }
  } finally {
    els.btnExtractFollowup.disabled = false;
  }
}
