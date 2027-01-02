import { API_BASE, RAW_PROF_URL } from "./config.js";
import { els } from "./dom.js";
import { EXTRACT_INSTRUCTIONS } from "./instructions.js";
import { state } from "./state.js";
import {
  clearError,
  escapeHtml,
  fetchWithRetry,
  showConfirm,
  showError,
  showToast,
} from "./utils.js";

export async function loadRawQueue() {
  try {
    const res = await fetch(RAW_PROF_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.rawQueueProfessors = Array.isArray(data)
      ? data
      : Array.isArray(data.professors)
        ? data.professors
        : [];
  } catch {
    state.rawQueueProfessors = [];
  }
  if (els.extractAvailableCount) {
    els.extractAvailableCount.textContent = String(
      state.rawQueueProfessors.length,
    );
  }
}

export async function loadReadyQueue() {
  try {
    const res = await fetch(`${API_BASE}/api/ready`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();
    const count = Array.isArray(rows) ? rows.length : 0;
    if (els.sendReadyCount) els.sendReadyCount.textContent = String(count);
    return rows;
  } catch {
    if (els.sendReadyCount) els.sendReadyCount.textContent = "0";
    return [];
  }
}

export function handleExtractSlice() {
  const start = Math.max(0, Number(els.extractStart?.value) || 0);
  const end = Math.max(start, Number(els.extractEnd?.value) || start);
  const sliced = state.rawQueueProfessors.slice(start, end);

  if (!sliced.length) {
    showToast(`No professors found in range ${start} - ${end}.`, true);
    return;
  }

  const lines = sliced.map((r) => {
    const name = r["Professor Name"] || r.Name || r.name || "";
    const email = r["Prof. Email"] || r.Email || r.email || "";
    const rawAreas = r["Research Areas"] || r["research areas"] || "";
    const areas = Array.isArray(rawAreas) ? rawAreas.join(", ") : rawAreas;
    return `${name} | ${email} | ${areas}`;
  });

  if (els.extractOutputText) {
    els.extractOutputText.value = `${EXTRACT_INSTRUCTIONS}\n${lines.join("\n")}`;
  }
  showToast(`Extracted ${sliced.length} professor(s) (${start} - ${end}).`);
}

export async function handleCopyExtractText() {
  const text = (els.extractOutputText?.value || "").trim();
  if (!text) {
    showToast("Nothing to copy yet.", true);
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast("Copied instructions + professors list.");
  } catch {
    els.extractOutputText?.select();
    document.execCommand("copy");
    showToast("Copied to clipboard.");
  }
}

export function renderExtractPreview() {
  if (els.extractPreviewCount) {
    els.extractPreviewCount.textContent = String(
      state.previewProfessors.length,
    );
  }
  if (!state.previewProfessors.length) {
    els.extractPreviewSection?.classList.add("hidden");
    if (els.extractPreviewList) els.extractPreviewList.innerHTML = "";
    if (els.extractInsertBtn) els.extractInsertBtn.disabled = true;
    return;
  }

  els.extractPreviewSection?.classList.remove("hidden");
  if (els.extractInsertBtn) els.extractInsertBtn.disabled = false;

  if (!els.extractPreviewList) return;
  els.extractPreviewList.innerHTML = state.previewProfessors
    .map(
      (p, idx) => `
    <div class="extract-preview-card" data-idx="${idx}">
      <div class="extract-preview-card-header">
        <span>#${idx + 1} — ${escapeHtml(p.Name || p.name || "Professor")}</span>
        <button type="button" class="raw-card-btn delete-btn extract-remove-card-btn" data-idx="${idx}">Remove</button>
      </div>
      <div class="extract-form-grid">
        <div class="extract-field">
          <label>Name</label>
          <input type="text" data-field="Name" data-idx="${idx}" value="${escapeHtml(p.Name || p.name || "")}" />
        </div>
        <div class="extract-field">
          <label>Last Name</label>
          <input type="text" data-field="last name" data-idx="${idx}" value="${escapeHtml(p["last name"] || p.lastName || "")}" />
        </div>
        <div class="extract-field">
          <label>Email</label>
          <input type="email" data-field="Email" data-idx="${idx}" value="${escapeHtml(p.Email || p.email || "")}" />
        </div>
        <div class="extract-field">
          <label>Department</label>
          <input type="text" data-field="department" data-idx="${idx}" value="${escapeHtml(p.department || p.Department || "")}" />
        </div>
        <div class="extract-field full-width">
          <label>Research Areas</label>
          <textarea data-field="research areas" data-idx="${idx}">${escapeHtml(p["research areas"] || p["Research Areas"] || "")}</textarea>
        </div>
        <div class="extract-field full-width">
          <label>Subject</label>
          <input type="text" data-field="subject" data-idx="${idx}" value="${escapeHtml(p.subject || "")}" />
        </div>
        <div class="extract-field full-width">
          <label>Body 1</label>
          <textarea data-field="body1" data-idx="${idx}">${escapeHtml(p.body1 || "")}</textarea>
        </div>
        <div class="extract-field full-width">
          <label>Body 2</label>
          <textarea data-field="body 2" data-idx="${idx}">${escapeHtml(p["body 2"] || p.body2 || "")}</textarea>
        </div>
        <div class="extract-field">
          <label>Active Body (1 or 2)</label>
          <select data-field="body" data-idx="${idx}">
            <option value="1" ${Number(p.body) === 2 ? "" : "selected"}>1</option>
            <option value="2" ${Number(p.body) === 2 ? "selected" : ""}>2</option>
          </select>
        </div>
      </div>
    </div>`,
    )
    .join("");
}

export function handlePreviewJson() {
  const rawText = (els.extractJsonInput?.value || "").trim();
  if (!rawText) {
    showToast("Paste JSON text first.", true);
    return;
  }
  try {
    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    state.previewProfessors = list.map((p) => ({
      ...p,
      body: Number(p.body) === 2 ? 2 : 1,
    }));
    renderExtractPreview();
    showToast(
      `Loaded ${state.previewProfessors.length} record(s) for preview.`,
    );
  } catch (err) {
    showToast(`Invalid JSON: ${err.message}`, true);
  }
}

export async function handleInsertPreview() {
  if (!state.previewProfessors.length) return;

  const confirmed = await showConfirm({
    title: "Insert to ready_queue",
    message: `Append ${state.previewProfessors.length} professor(s) into ready_queue and remove them from raw_queue?`,
    confirmText: "Insert",
    isDanger: false,
  });
  if (!confirmed) return;

  clearError();
  if (els.extractInsertBtn) els.extractInsertBtn.disabled = true;

  try {
    const payload = state.previewProfessors.map((p) => ({
      ...p,
      body: Number(p.body) === 2 ? 2 : 1,
    }));

    const data = await fetchWithRetry(
      `${API_BASE}/api/ready/insert`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ professors: payload }),
      },
      3,
      1500,
    );

    const dupNote =
      data.skipped_duplicates > 0
        ? ` (${data.skipped_duplicates} duplicate(s) skipped)`
        : "";
    showToast(
      `Inserted ${data.appended} into ready_queue${dupNote}. Removed ${data.removed_from_raw} from raw_queue (${data.raw_remaining} left).`,
    );

    state.previewProfessors = [];
    if (els.extractJsonInput) els.extractJsonInput.value = "";
    if (els.extractOutputText) els.extractOutputText.value = "";
    renderExtractPreview();

    await loadRawQueue();
    await loadReadyQueue();
  } catch (err) {
    showError(`Insert failed: ${err.message}`);
    showToast(`Insert failed: ${err.message}`, true);
    if (els.extractInsertBtn) els.extractInsertBtn.disabled = false;
  }
}
