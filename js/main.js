import { API_BASE, DEFAULT_JSON_URL, PAGE_TO_HASH } from "./config.js";import {
  closeModal,
  filterByDays,
  loadPayload,
  openModal,
  refreshView,
  renderTable,
} from "./dashboard.js";
import { els } from "./dom.js";
import {
  handleCopyExtractText,
  handleExtractSlice,
  handleInsertPreview,
  handlePreviewJson,
  loadRawQueue,
  loadReadyQueue,
  renderExtractPreview,
} from "./extract.js";
import { handleExtractFollowup, loadFollowupQueue } from "./followup.js";
import {
  deleteRawProfessor,
  extractSelectedToRaw,
  fetchUniversitiesList,
  getFilteredRawRows,
  loadUniversityProfessors,
  renderRawGrid,
  saveRawSelection,
  toggleRawLater,
} from "./raw.js";
import {
  handleGmailSync,
  loadGmailResponses,
  renderResponsesTable,
} from "./responses.js";
import {
  checkKaggleStatus,
  fetchKaggleOutput,
  runKaggleNotebook,
} from "./send.js";
import { state } from "./state.js";
import { showError } from "./utils.js";

function getPageFromHash() {
  const hash = window.location.hash.toLowerCase();
  if (hash === "#raw_professors" || hash === "#raw") return "raw";
  if (hash === "#extract_professors" || hash === "#extract") return "extract";
  if (hash === "#send" || hash === "#drafter") return "send";
  if (hash === "#followup" || hash === "#follow_up") return "followup";
  if (
    hash === "#responses" ||
    hash === "#gmail_sync" ||
    hash === "#gmail-sync"
  ) {
    return "responses";
  }
  return "home";
}

function switchPage(pageKey, updateHash = true) {
  els.navBtns.forEach((btn) =>
    btn.classList.toggle("active", btn.dataset.page === pageKey),
  );
  Object.entries(els.pages).forEach(([k, el]) => {
    if (el) el.classList.toggle("hidden", k !== pageKey);
  });
  if (pageKey === "responses") {
    loadGmailResponses();
  }
  if (updateHash) {
    const targetHash = PAGE_TO_HASH[pageKey] || "#home";
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }
}

function closeMobileSidebar() {
  els.sidebar?.classList.remove("open");
  els.sidebarBackdrop?.classList.remove("open");
}

function toggleMobileSidebar() {
  els.sidebar?.classList.toggle("open");
  els.sidebarBackdrop?.classList.toggle("open");
}

async function init() {
  switchPage(getPageFromHash(), false);

  const loadDb = async () => {
  try {
    const [dbRes, infoRes] = await Promise.all([
      fetch(DEFAULT_JSON_URL, { cache: "no-store" }),
      fetch(`${API_BASE}/`, { cache: "no-store" }),
    ]);

    if (!dbRes.ok) throw new Error(`HTTP ${dbRes.status}`);

    let dbLabel = "Neon Postgres";
    if (infoRes.ok) {
      const info = await infoRes.json();
      if (info.project_name) {
        dbLabel = info.project_name;
        if (els.dbProjectName) {
          els.dbProjectName.textContent = `DB: ${info.project_name}`;
        }
      }
    }

    loadPayload(await dbRes.json(), dbLabel);
  } catch (err) {
    if (els.lastUpdated) {
      els.lastUpdated.textContent = "Waiting for database";
    }
    if (els.sidebarDbStatus) {
      els.sidebarDbStatus.textContent = "DB: not loaded";
    }
    if (els.dbProjectName) {
      els.dbProjectName.textContent = "DB: offline";
    }
    console.error("loadDb failed:", err);
  }
};

  await Promise.allSettled([
    loadDb(),
    fetchUniversitiesList(),
    loadRawQueue(),
    loadReadyQueue(),
    loadFollowupQueue(),
    loadGmailResponses(),
  ]);
}

// Scroll to top
if (els.scrollTopBtn) {
  window.addEventListener("scroll", () => {
    els.scrollTopBtn.classList.toggle("hidden", window.scrollY < 300);
  });
  els.scrollTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// Mobile sidebar drawer
els.sidebarToggle?.addEventListener("click", toggleMobileSidebar);
els.sidebarBackdrop?.addEventListener("click", closeMobileSidebar);

// Sidebar navigation
els.navBtns.forEach((btn) =>
  btn.addEventListener("click", () => {
    switchPage(btn.dataset.page);
    closeMobileSidebar();
  }),
);
window.addEventListener("hashchange", () => {
  switchPage(getPageFromHash(), false);
});

// Dashboard events
els.dayFilters?.addEventListener("click", (e) => {
  const btn = e.target.closest(".filter-btn");
  if (!btn) return;
  els.dayFilters
    .querySelectorAll(".filter-btn")
    .forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  state.selectedDays = btn.dataset.days;
  state.currentPage = 1;
  refreshView();
});

els.fileInput?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      loadPayload(JSON.parse(String(reader.result)), file.name);
    } catch (err) {
      showError(`Invalid JSON file: ${err.message}`);
    }
  };
  reader.readAsText(file);
});

els.searchInput?.addEventListener("input", () => {
  state.currentPage = 1;
  refreshView();
});
els.typeFilter?.addEventListener("change", () => {
  state.currentPage = 1;
  refreshView();
});
els.followupFilter?.addEventListener("change", () => {
  state.currentPage = 1;
  refreshView();
});

els.pagePrev?.addEventListener("click", () => {
  if (state.currentPage > 1) {
    state.currentPage -= 1;
    renderTable(filterByDays(state.allProfessors, state.selectedDays));
  }
});
els.pageNext?.addEventListener("click", () => {
  state.currentPage += 1;
  renderTable(filterByDays(state.allProfessors, state.selectedDays));
});

els.tbody?.addEventListener("click", (e) => {
  const viewBtn = e.target.closest(".view-btn");
  if (!viewBtn) return;
  const row = state.allProfessors.find(
    (r) => r.id === String(viewBtn.dataset.id),
  );
  if (row) openModal(row);
});

// Raw page events
els.univSelect?.addEventListener("change", () =>
  loadUniversityProfessors(els.univSelect.value),
);
els.rawSearch?.addEventListener("input", renderRawGrid);
els.rawGrid?.addEventListener("click", (e) => {
  const selBtn = e.target.closest(".raw-select-btn");
  if (selBtn) {
    const id = selBtn.dataset.rawId;
    if (state.selectedRawIds.has(id)) state.selectedRawIds.delete(id);
    else state.selectedRawIds.add(id);
    saveRawSelection();
    renderRawGrid();
    return;
  }

  const delBtn = e.target.closest(".raw-delete-btn");
  if (delBtn) {
    const target = state.rawProfessors.find(
      (r) => r._rawId === delBtn.dataset.rawId,
    );
    if (target) deleteRawProfessor(target);
  }

  const laterBtn = e.target.closest(".raw-later-btn");
  if (laterBtn) {
    const target = state.rawProfessors.find(
      (r) => r._rawId === laterBtn.dataset.rawId,
    );
    if (target) toggleRawLater(target);
    return;
  }
});
els.rawSelectAll?.addEventListener("click", () => {
  getFilteredRawRows().forEach((r) => state.selectedRawIds.add(r._rawId));
  saveRawSelection();
  renderRawGrid();
});
els.rawClearSel?.addEventListener("click", () => {
  state.selectedRawIds.clear();
  saveRawSelection();
  renderRawGrid();
});
els.exportRawBtn?.addEventListener("click", extractSelectedToRaw);

// Modal events
els.modalClose?.addEventListener("click", closeModal);
els.modalBackdrop?.addEventListener("click", closeModal);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

// Follow Up events
els.btnExtractFollowup?.addEventListener("click", handleExtractFollowup);

// Responses & Gmail Sync events
els.btnGmailSync?.addEventListener("click", handleGmailSync);
els.respFilterType?.addEventListener("change", renderResponsesTable);
els.respFilterSaved?.addEventListener("change", renderResponsesTable);
els.respFilterDays?.addEventListener("change", renderResponsesTable);

// Send / Drafter (Kaggle) events
els.sendRunKaggleBtn?.addEventListener("click", runKaggleNotebook);
els.sendCheckStatusBtn?.addEventListener("click", checkKaggleStatus);
els.sendFetchOutputBtn?.addEventListener("click", fetchKaggleOutput);

// Extract Professors page events
els.extractSliceBtn?.addEventListener("click", handleExtractSlice);
els.extractCopyBtn?.addEventListener("click", handleCopyExtractText);
els.extractPreviewBtn?.addEventListener("click", handlePreviewJson);
els.extractInsertBtn?.addEventListener("click", handleInsertPreview);
els.extractClearPreviewBtn?.addEventListener("click", () => {
  state.previewProfessors = [];
  renderExtractPreview();
});
els.extractPreviewList?.addEventListener("input", (e) => {
  const el = e.target;
  const idx = Number(el.dataset.idx);
  const field = el.dataset.field;
  if (!Number.isNaN(idx) && field && state.previewProfessors[idx]) {
    state.previewProfessors[idx][field] =
      field === "body" ? Number(el.value) : el.value;
  }
});
els.extractPreviewList?.addEventListener("click", (e) => {
  const btn = e.target.closest(".extract-remove-card-btn");
  if (!btn) return;
  const idx = Number(btn.dataset.idx);
  state.previewProfessors.splice(idx, 1);
  renderExtractPreview();
});

els.rawLaterFilter?.addEventListener("change", renderRawGrid);

init();
