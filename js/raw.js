import { API_BASE } from "./config.js";
import { els } from "./dom.js";
import { isMatchingArea } from "./keywords.js";
import { state } from "./state.js";
import {
  clearError,
  escapeHtml,
  fetchWithRetry,
  parseResearchAreas,
  showConfirm,
  showError,
  showToast,
} from "./utils.js";

export function saveRawSelection() {
  if (!state.currentUnivSlug) return;
  sessionStorage.setItem(
    `selected_raw_${state.currentUnivSlug}`,
    JSON.stringify(Array.from(state.selectedRawIds)),
  );
}

export function restoreRawSelection(slug) {
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(`selected_raw_${slug}`) || "[]",
    );
    state.selectedRawIds = new Set(Array.isArray(saved) ? saved : []);
  } catch {
    state.selectedRawIds = new Set();
  }
}

function mapRawRow(r, idx, univSlug) {
  return {
    ...r,
    _rawId: String(r.id ?? `${univSlug}_${idx}`),
    _name: r["Professor Name"] || r.Name || r.name || "",
    _email: r["Prof. Email"] || r.Email || r.email || "",
    _dept: r.Department || r.department || "",
    _areas: r["Research Areas"] || r["research areas"] || "",
    _later: Number(r.later) === 1 ? 1 : 0,
    _univId: univSlug,
  };
}

function updateRawStatusBanner() {
  const total = state.universitiesMeta.reduce(
    (acc, u) => acc + (u.count || 0),
    0,
  );
  const lastTag = state.lastUniversity
    ? ` | Last used: ${state.lastUniversity}`
    : "";
  if (els.rawStatus) {
    els.rawStatus.textContent = `Connected to API (${state.universitiesMeta.length} universities, ${total} professors)${lastTag}`;
  }
}

function renderUnivDropdown(selectedSlug = "") {
  if (els.univSelect) {
    els.univSelect.innerHTML =
      '<option value="">-- Select University --</option>' +
      state.universitiesMeta
        .map((u) => {
          const tag = u.slug === state.lastUniversity ? " (Last used)" : "";
          return `<option value="${escapeHtml(u.slug)}">${escapeHtml(u.slug)} (${u.count})${tag}</option>`;
        })
        .join("");

    if (
      selectedSlug &&
      state.universitiesMeta.some((u) => u.slug === selectedSlug)
    ) {
      els.univSelect.value = selectedSlug;
    }
  }

  const total = state.universitiesMeta.reduce(
    (acc, u) => acc + (u.count || 0),
    0,
  );
  if (els.sidebarRawStatus) {
    els.sidebarRawStatus.textContent = `API: ${state.universitiesMeta.length} univs (${total} rows)`;
  }
}

export async function fetchUniversitiesList() {
  clearError();
  try {
    const [univRes, logRes] = await Promise.all([
      fetch(`${API_BASE}/api/universities`, { cache: "no-store" }),
      fetch(`${API_BASE}/api/extraction-log`, { cache: "no-store" }),
    ]);
    if (!univRes.ok) throw new Error(`HTTP ${univRes.status}`);
    const univData = await univRes.json();
    state.universitiesMeta = univData.universities || [];

    if (logRes.ok) {
      const logData = await logRes.json();
      state.lastUniversity = logData.last_university || "";
    }

    renderUnivDropdown(state.currentUnivSlug);
    updateRawStatusBanner();
    renderRawGrid();
  } catch (err) {
    if (els.rawStatus) {
      els.rawStatus.textContent = `Could not connect to API (${API_BASE})`;
    }
    if (els.sidebarRawStatus) {
      els.sidebarRawStatus.textContent = "API: disconnected";
    }
    showError(`FastAPI connection failed: ${err.message}`);
  }
}

export async function loadUniversityProfessors(slug) {
  state.currentUnivSlug = slug;
  restoreRawSelection(slug);
  updateRawSelectedCount();

  if (!slug) {
    state.rawProfessors = [];
    renderRawGrid();
    return;
  }

  clearError();
  if (els.rawGrid) {
    els.rawGrid.innerHTML =
      '<p class="subtitle">Loading professors from API...</p>';
  }

  try {
    const res = await fetch(
      `${API_BASE}/api/universities/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const rows = data.professors || [];
    state.rawProfessors = rows.map((r, idx) => mapRawRow(r, idx, slug));
    if (els.rawStatus) {
      els.rawStatus.textContent = `Loaded ${slug}.json (${state.rawProfessors.length} professors)`;
    }
    renderRawGrid();
  } catch (err) {
    state.rawProfessors = [];
    showError(`Could not load ${slug}.json: ${err.message}`);
    renderRawGrid();
  }
}

function updateLocalUnivCount(slug, newCount) {
  const entry = state.universitiesMeta.find((u) => u.slug === slug);
  if (entry) entry.count = newCount;
  renderUnivDropdown(slug);
}

export function getFilteredRawRows() {
  if (!state.currentUnivSlug) return [];
  const query = (els.rawSearch?.value || "").trim().toLowerCase();
  const laterVal = els.rawLaterFilter?.value || "all";

  return state.rawProfessors.filter((r) => {
    if (laterVal === "later" && r._later !== 1) return false;
    if (laterVal === "not_later" && r._later === 1) return false;
    if (!query) return true;
    return [r._name, r._email, r._dept, r._areas]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });
}

export function renderRawGrid() {
  if (!els.rawGrid) return;
  const rows = getFilteredRawRows();
  if (els.rawUnivTitle) {
    els.rawUnivTitle.textContent = state.currentUnivSlug
      ? `${state.currentUnivSlug}.json`
      : "Select a university";
  }
  if (els.rawCount) {
    els.rawCount.textContent = `${rows.length} professor${rows.length === 1 ? "" : "s"}`;
  }

  if (!state.currentUnivSlug) {
    if (els.rawDeptSummary) {
      els.rawDeptSummary.classList.add("hidden");
      els.rawDeptSummary.innerHTML = "";
    }
    els.rawGrid.innerHTML =
      '<p class="subtitle">Choose a university from the dropdown to load its professors.</p>';
    updateRawSelectedCount();
    return;
  }

  if (!rows.length) {
    if (els.rawDeptSummary) {
      els.rawDeptSummary.classList.add("hidden");
      els.rawDeptSummary.innerHTML = "";
    }
    els.rawGrid.innerHTML =
      '<p class="subtitle">No professors match your search.</p>';
    updateRawSelectedCount();
    return;
  }

  const groups = new Map();
  for (const r of rows) {
    const deptName = (r._dept || "").trim() || "Unspecified";
    if (!groups.has(deptName)) groups.set(deptName, []);
    groups.get(deptName).push(r);
  }

  const sortedDepts = Array.from(groups.keys()).sort((a, b) =>
    a.localeCompare(b),
  );

  const selectedByDept = [];
  for (const deptName of sortedDepts) {
    const deptRows = groups.get(deptName);
    const selCount = deptRows.filter((r) =>
      state.selectedRawIds.has(r._rawId),
    ).length;
    if (selCount > 0) {
      selectedByDept.push({ deptName, selCount });
    }
  }

  if (els.rawDeptSummary) {
    if (selectedByDept.length > 0) {
      els.rawDeptSummary.classList.remove("hidden");
      els.rawDeptSummary.innerHTML = selectedByDept
        .map(
          (d) =>
            `<span class="dept-summary-chip">${escapeHtml(d.deptName)} - ${d.selCount}</span>`,
        )
        .join("");
    } else {
      els.rawDeptSummary.classList.add("hidden");
      els.rawDeptSummary.innerHTML = "";
    }
  }

  els.rawGrid.innerHTML = sortedDepts
    .map((deptName) => {
      const deptRows = groups.get(deptName);
      const selCount = deptRows.filter((r) =>
        state.selectedRawIds.has(r._rawId),
      ).length;

      const cardsHtml = deptRows
        .map((r) => {
          const isSel = state.selectedRawIds.has(r._rawId);
          const areas = parseResearchAreas(r._areas);
          const areasHtml = areas.length
            ? `<ul class="raw-areas-list">${areas
                .map((a) => {
                  const cls = isMatchingArea(a) ? ' class="area-match"' : "";
                  return `<li${cls}>${escapeHtml(a)}</li>`;
                })
                .join("")}</ul>`
            : '<p class="subtitle" style="margin:0;">-</p>';

          return `<div class="raw-card ${isSel ? "selected" : ""}" data-raw-id="${escapeHtml(r._rawId)}">
  <div class="raw-card-top">
    <div class="raw-card-body">
      <h3 class="raw-card-name">${escapeHtml(r._name || "-")}</h3>
      <p class="raw-card-email">${escapeHtml(r._email || "-")}</p>
      ${r._dept ? `<span class="raw-card-dept">${escapeHtml(r._dept)}</span>` : ""}
    </div>
    <div class="raw-card-actions">
      <button type="button" class="raw-card-btn raw-select-btn ${isSel ? "is-selected" : ""}" data-raw-id="${escapeHtml(r._rawId)}">
        ${isSel ? "Selected" : "Select"}
      </button>
      <button type="button" class="raw-card-btn delete-btn raw-delete-btn" data-raw-id="${escapeHtml(r._rawId)}">
        Delete
      </button>
      <button type="button" class="raw-card-btn raw-later-btn ${r._later === 1 ? "is-later" : ""}" data-raw-id="${escapeHtml(r._rawId)}">
        ${r._later === 1 ? "Later ✓" : "Later"}
      </button>
    </div>
  </div>
  <div class="raw-card-areas">
    <div class="raw-areas-label">Research Areas</div>
    ${areasHtml}
  </div>
</div>`;
        })
        .join("");

      return `
      <div class="dept-section">
        <div class="dept-sticky-header">
          <h3 class="dept-title">${escapeHtml(deptName)}</h3>
          <div class="dept-meta">
            ${deptRows.length} professor${deptRows.length === 1 ? "" : "s"}
            ${
              selCount > 0
                ? `<span class="dept-selected-badge">${selCount} selected</span>`
                : ""
            }
          </div>
        </div>
        <div class="raw-card-grid">
          ${cardsHtml}
        </div>
      </div>`;
    })
    .join("");

  updateRawSelectedCount();
}

export function updateRawSelectedCount() {
  const n = state.selectedRawIds.size;
  if (els.selectedCount) els.selectedCount.textContent = String(n);
  if (els.exportRawBtn) els.exportRawBtn.disabled = n === 0;
}

export async function deleteRawProfessor(target) {
  if (!state.currentUnivSlug || !target) return;

  const confirmed = await showConfirm({
    title: "Delete Professor",
    message: `Delete "${target._name || target._email}" from ${state.currentUnivSlug}.json?`,
    confirmText: "Delete",
    isDanger: true,
  });
  if (!confirmed) return;

  clearError();
  try {
    const data = await fetchWithRetry(
      `${API_BASE}/api/universities/${encodeURIComponent(state.currentUnivSlug)}/delete`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: target.id ? [String(target.id)] : [],
          emails: !target.id && target._email ? [target._email] : [],
        }),
      },
      3,
      1500,
    );

    state.selectedRawIds.delete(target._rawId);
    saveRawSelection();
    state.rawProfessors = state.rawProfessors.filter(
      (r) => r._rawId !== target._rawId,
    );
    updateLocalUnivCount(state.currentUnivSlug, data.remaining);
    renderRawGrid();
    showToast(
      `Deleted "${target._name || target._email}" from ${state.currentUnivSlug}.json`,
    );
  } catch (err) {
    showError(`Delete failed: ${err.message}`);
    showToast(`Delete failed: ${err.message}`, true);
  }
}

export async function extractSelectedToRaw() {
  if (!state.currentUnivSlug || !state.selectedRawIds.size) return;

  const pickedRows = state.rawProfessors.filter((r) =>
    state.selectedRawIds.has(r._rawId),
  );
  const total = pickedRows.length;
  const BATCH_SIZE = 5;
  const totalBatches = Math.ceil(total / BATCH_SIZE);

  const confirmed = await showConfirm({
    title: "Extract to raw_queue",
    message: `Extract ${total} professor(s) in ${totalBatches} batch(es) of ${BATCH_SIZE} and remove them from ${state.currentUnivSlug}?`,
    confirmText: "Extract",
    isDanger: false,
  });
  if (!confirmed) return;

  clearError();
  if (els.exportRawBtn) els.exportRawBtn.disabled = true;

  let totalAppended = 0;
  let totalRemoved = 0;
  let lastRawTotal = 0;
  let lastRemaining = 0;

  try {
    for (let b = 0; b < totalBatches; b++) {
      const start = b * BATCH_SIZE;
      const batchRows = pickedRows.slice(start, start + BATCH_SIZE);
      const batchIds = new Set(batchRows.map((r) => r._rawId));
      const payload = batchRows.map(
        ({ _rawId, _name, _email, _dept, _areas, _univId, ...orig }) => orig,
      );

      showToast(`Extracting batch ${b + 1} of ${totalBatches}...`);

      const data = await fetchWithRetry(
        `${API_BASE}/api/universities/${encodeURIComponent(state.currentUnivSlug)}/extract`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ selected: payload }),
        },
        3,
        1500,
      );

      totalAppended += data.appended_to_raw || 0;
      totalRemoved += data.removed_from_university || 0;
      lastRawTotal = data.raw_total;
      lastRemaining = data.remaining_in_university;

      state.rawProfessors = state.rawProfessors.filter(
        (r) => !batchIds.has(r._rawId),
      );
      batchIds.forEach((id) => state.selectedRawIds.delete(id));
      saveRawSelection();
      updateLocalUnivCount(state.currentUnivSlug, lastRemaining);
      renderRawGrid();
    }

    state.lastUniversity = state.currentUnivSlug;
    renderUnivDropdown(state.currentUnivSlug);
    updateRawStatusBanner();
    sessionStorage.removeItem(`selected_raw_${state.currentUnivSlug}`);
    showToast(
      `Done! Added ${totalAppended} to raw_queue (total: ${lastRawTotal}). Removed ${totalRemoved} from ${state.currentUnivSlug}.`,
    );
  } catch (err) {
    showError(
      `Extract stopped: ${err.message}. Already-completed batches were saved; click Extract again to retry the remaining ones.`,
    );
    showToast(`Extract failed: ${err.message}`, true);
    updateRawSelectedCount();
  }
}

export async function toggleRawLater(target) {
  if (!target || !target.id) return;

  clearError();
  try {
    const data = await fetchWithRetry(
      `${API_BASE}/api/universities/later`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: target.id }),
      },
      3,
      1500,
    );

    target._later = Number(data.later) === 1 ? 1 : 0;
    target.later = target._later;
    renderRawGrid();
    showToast(
      target._later === 1
        ? `Saved "${target._name || target._email}" for later.`
        : `Removed "${target._name || target._email}" from later.`,
    );
  } catch (err) {
    showError(`Failed to update later status: ${err.message}`);
    showToast(`Failed to update later status: ${err.message}`, true);
  }
}
