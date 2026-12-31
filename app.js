(() => {
  // For local testing use http://127.0.0.1:8000
  // For Render deployment change to https://outeach.onrender.com (no trailing slash)
  const API_BASE = "https://outeach.onrender.com";
  const DEFAULT_JSON_URL = "https://outeach.onrender.com/api/db";
  const raw_prof = "https://outeach.onrender.com/api/raw";
  const PAGE_SIZE = 100;
  let allProfessors = [];
  let universitiesMeta = [];
  let currentUnivSlug = "";
  let rawProfessors = [];
  let selectedRawIds = new Set();
  let selectedDays = "7";
  let currentPage = 1;
  let timelineChart = null;
  let typesChart = null;
  let rateChart = null;
  let lastUniversity = "";

  let rawQueueProfessors = [];
  let previewProfessors = [];
  let liveLogTimer = null;

  const EXTRACT_INSTRUCTIONS = `# Academic Professor Research Matching Assistant

You are an academic research assistant helping a computer science graduate find potential MS or PhD supervisors and write short, personalized research alignment paragraphs.

I will give you a list of professors with their name, email address, and unverified research areas(if possible).

Your job is to research each professor, find their relevant paper(paper), verify their actual work, pick the strongest genuine match with my projects, and return ONLY a valid JSON array.

## Critical Style Rules

- Write in very natural, simple, plain English.
- Never use hyphenated words anywhere in subject, body1, or body2. Write separate words instead (for example: multi organelle, time series, deep learning, AI based, first author, high level, self attention).
- Never use dashes or em dashes inside body1 or body2.
- Never add extra sentences, compliments, greetings, or details outside the two approved templates.
- Never copy and paste a list of research areas into body1 or body2.
- Never invent papers, projects, methods, or affiliations.

## My Background

I completed my BS in Computer Science from the University of Okara, Pakistan. I am a Research Fellow at Fatima Institute for Global AI Research and collaborating with a senior data scientist associated with the MRC Laboratory of Molecular Biology and the University of Cambridge.

My current research:
1. My main research is on 3D cell organelle segmentation where I am developing computational methods such as patch sampling, dataset(3D cellmap) preparation, deep learning methods such as 3D Unet with branches, advance loss functions, model evaluations. My first author paper on foreground seeded patch sampling for 3D multi organelle segmentation in volume electron microscopy was accepted at the NeurIPS 2026 NewInML Workshop.
2. PhytoNet++: I am also working on sugarcane disease classification and developing CanNet: attention based model. I collected 50,000 sugarcane disease images across 7 diseases. I performed benchmarking on 5 deep learning models and found the domain shift problem.

My research interests include AI, deep learning, computer vision, machine learning, biomedical imaging, computational biology, medical AI, neuroimaging, agricultural AI, scientific computing, and bioinformatics.

## 2. My Projects

-> Project 1: Low SNR Signal Detection
- Problem: Deep learning detectors can struggle on raw, noisy one second sensor signals without classical filtering, and weak signal drops can look like training failures.
- What I did: Reproduced Lacy et al. (2024) across 180,000 synthetic windows (plus 1.96 dB to minus 32.02 dB) with orthogonal initialization and forget gate bias tuning, then compared causal TCN and TCN with temporal attention against the Matched Filter ceiling.
- What I achieved: Matched the paper within plus or minus 1.00% across most noise levels, lifted minus 32.02 dB LSTM accuracy from 50.15% to 57.43%, and matched LSTM accuracy with roughly 2.5x fewer parameters while improving AUROC with temporal attention.
- Good match for: signal processing, time series classification, sequence modeling, temporal convolutions, attention mechanisms, noise robustness, sensor analytics.

-> Project 2: Hypo TCN
- Problem: Reactive ICU alarms fire too late to prevent dangerous drops in mean arterial pressure, while EHR data suffers from irregular sampling, missingness, and severe class imbalance.
- What I did: Built a dual mechanism model on PhysioNet 2019 using 3, 6 and 12 hour windows, missingness masks, forward filling, causal 1D convolutions, multi head self attention, weighted focal loss, and patient level splits to forecast hypotension 3, 6, and 12 hours ahead.
- What I achieved: Reached a peak AUROC of 0.896 across forecasting horizons while preventing future leakage and focusing gradients on rare crash events.
- Good match for: clinical AI, ICU forecasting, irregular time series, electronic health records, risk prediction, attention models.

-> Project 3: SAST Net
- Problem: Heavy cloud based drowsiness models add latency and privacy risk, while lightweight eye detectors fail under RGB lighting shifts and 3.2 to 1 open vs closed eye imbalance.
- What I did: Built a decoupled edge architecture using 468 point square eye cropping on 139,804 CEW RGB images, depthwise separable convolutions (The Bridge), and an isolated classifier trained with loss weighting instead of undersampling.
- What I achieved: Reached 96.24% validation accuracy and 0.9940 AUROC on 27,961 test images with only 196 false positives, preserving data diversity for edge deployment.
- Good match for: edge computer vision, driver monitoring, lightweight CNNs, domain adaptation, class imbalance, facial landmarks.

-> Project 4: First Principles Transformer
- Problem: High level deep learning libraries hide how attention masks, normalization, and parameter updates interact with gradients during sequence to sequence training.
- What I did: Built a six layer encoder and decoder Transformer from scratch using tensor operations and autograd, including manual positional encodings, causal masking, cross attention routing, custom negative log likelihood loss, and manual SGD updates on synthetic English to Urdu translation.
- What I achieved: Verified end to end sequence to sequence mechanics, autoregressive decoding, and manual backward routing without relying on built in optimizers or Transformer modules.
- Good match for: neural network foundations, sequence modeling, machine translation, optimization dynamics, gradient flow, low resource languages.

-> Project 5: GemmaSight
- Problem: Determining MSI High vs MSS status in colorectal cancer using PCR or NGS takes weeks, delaying immunotherapy planning.
- What I did: Built a five stage multimodal pipeline on 224 by 224 H and E tissue crops fusing frozen Path Foundation and MedSigLIP embeddings, training a regularized MLP, retrieving top 3 similar cases with FAISS cosine similarity, generating occlusion heatmaps, and drafting grounded reports with MedGemma 4B.
- What I achieved: Enabled rapid evidence backed pathology reporting with spatial interpretability and case based retrieval while addressing class imbalance through AUROC focused evaluation.
- Good match for: computational pathology, cancer imaging, digital pathology, multimodal AI, retrieval augmented generation, explainable AI, clinical decision support.

-> Project 6: OrganelleNet (3D Volume EM Segmentation)
- Problem: Segmenting 29 subcellular organelles in 3D electron microscopy (Janelia CellMap) suffers from severe class imbalance, sparse labels, and small organelle underrepresentation, structural complexity.
- What I did: Developed multiscale 3D segmentation with foreground seeded patch sampling, crop level splits, ignore index masking, and adaptive sampling, benchmarked against retrained baselines.
- What I achieved: Improved representation of small and rare 3D structures, with first author work on foreground seeded patch sampling accepted at the NeurIPS 2026 NewInML Workshop. Segmentation performance increased up to 0.53 mDice score.
- Good match for: 3D segmentation, electron microscopy, volume EM, biomedical imaging, cellular biology, class imbalance, sparse annotations, scientific computing.

## Project URL Mapping

Use only these exact URLs when linking a matched project:
{
  "Low-SNR Signal Detection": "https://github.com/msaleem-aisci/low_snr_detection",
  "PhytoNet++": "https://github.com/msaleem-aisci/phytonetplusplus",
  "SAST-Net": "https://github.com/msaleem-aisci/eyeblinking",
  "First-Principles Transformer": "https://github.com/msaleem-aisci/first-principle-transformer",
  "gemmasight": "https://github.com/msaleem-aisci/gemmasight",
  "hypo-tcn": "https://github.com/msaleem-aisci/hypo-tcn",
  "OrganelleNet": "https://github.com/msaleem-aisci/organellenet"
}

## 3. Research Each Professor

For each professor:

1. Use their name, email, and institution to find their official university profile and current lab page.
2. Verify their actual research areas instead of trusting my unverified areas.
3. Find recent papers and active projects, ideally from the last five years.
4. Read the core problem and methods used in those papers.
5. Compare their work against all six projects above and pick the single strongest real connection.

Focus on true research alignment, not simple keyword overlap. If a detail cannot be verified, leave it out.

## 4. Choose the Exact Template

Decide the version based on the professor's actual research work, not just their department title.

**Version 1: CS, AI, ML, and Computing Professors**
Use when the professor builds AI methods, machine learning models, computer vision algorithms, or new computational methods.

Use this exact wording only:
"I recently read your work on [specific research topic or paper focus] which I found closely aligned with my research interests. In my recent project, <a href=\\"[project_url]\\">[project name]</a>, I worked on [short plain description of my related project or problem]. I am interested in exploring [shared research topic] further by joining your research group as an MS or PhD student in the upcoming intake."

**Version 2: Professors from Other Scientific Departments**
Use when the professor mainly works in biology, chemistry, neuroscience, medicine, agriculture, or another science field and applies computational or AI tools in their research.

Use this exact wording only:
"I recently explored your research on [specific research topic or area where they apply computational methods] which I found very interesting. I am very interested in applying my AI and computing background to your research, specifically in [professor research focus] by joining your research group as an MS or PhD student in the upcoming intake."

## 5. Body 1 and Body 2 Rules

- **body1:** Your strongest real connection using Version 1 or Version 2 above. Match it to the closest project from Section 2.
- **body2:** A second, different research direction from the same professor using Version 1 or Version 2 above. Do not repeat or reword body1. If there is no second genuine match, leave body2 empty ("").
- Follow the chosen template word for word. Only replace the bracketed parts.
- Keep every filled phrase short, specific, natural, and in plain English with zero hyphens.

## 6. Subject

Write a short 3 to 5 word phrase showing the overlap between the professor's work and AI or computing.

Examples:
- Neuroimaging and AI
- Computational Biology and ML
- AI for Cancer Imaging
- Deep Learning for Microscopy
- AI for Neuroscience
- Computational Chemistry and ML

Do not use generic subjects like Prospective Student or Research Collaboration. Do not use hyphens.

## 7. Output Format

Return ONLY a valid JSON array with no markdown commentary outside the JSON. Each object must contain these exact keys:

[
  {
    "Name": "",
    "last name": "",
    "Email": "",
    "research areas": "",
    "subject": "",
    "body1": "",
    "body 2": "",
    "department": ""
  }
]

Rules:
- One object per professor.
- Keep the exact email address I provided.
- Put only the verified last name with no Dr or Prof title.
- Properly escape any double quotes inside HTML tags in body1 or body2.
- No extra text or notes outside the JSON array.
- Check every word in subject, body1, and body 2 before outputting: remove any hyphens and any extra sentences outside the exact template.

## 8. Input
name | email | Unverified areas

Professor's List:`;

  const els = {
    navBtns: document.querySelectorAll(".nav-btn"),
    sidebarDbStatus: document.getElementById("sidebar-db-status"),
    sidebarRawStatus: document.getElementById("sidebar-raw-status"),
    pages: {
      home: document.getElementById("page-home"),
      raw: document.getElementById("page-raw"),
      extract: document.getElementById("page-extract"),
      send: document.getElementById("page-send"),
      followup: document.getElementById("page-followup"),
      responses: document.getElementById("page-responses"),
    },
    lastUpdated: document.getElementById("last-updated"),
    errorBanner: document.getElementById("error-banner"),
    dayFilters: document.getElementById("day-filters"),
    fileInput: document.getElementById("json-file-input"),
    kpiSent: document.getElementById("kpi-sent"),
    kpiSentNote: document.getElementById("kpi-sent-note"),
    kpiFollowups: document.getElementById("kpi-followups"),
    kpiFollowupsNote: document.getElementById("kpi-followups-note"),
    kpiResponses: document.getElementById("kpi-responses"),
    kpiResponseRate: document.getElementById("kpi-response-rate"),
    kpiPositive: document.getElementById("kpi-positive"),
    timelineMeta: document.getElementById("timeline-meta"),
    rateMeta: document.getElementById("rate-meta"),
    typesMeta: document.getElementById("types-meta"),
    tableCount: document.getElementById("table-count"),
    tbody: document.getElementById("professors-tbody"),
    paginationInfo: document.getElementById("pagination-info"),
    pagePrev: document.getElementById("page-prev"),
    pageNext: document.getElementById("page-next"),
    searchInput: document.getElementById("search-input"),
    typeFilter: document.getElementById("type-filter"),
    followupFilter: document.getElementById("followup-filter"),
    rawStatus: document.getElementById("raw-status"),
    rawJsonInput: document.getElementById("raw-json-input"),
    univSelect: document.getElementById("univ-select"),
    rawSearch: document.getElementById("raw-search"),
    rawSelectAll: document.getElementById("raw-select-all"),
    rawClearSel: document.getElementById("raw-clear-sel"),
    rawUnivTitle: document.getElementById("raw-univ-title"),
    rawCount: document.getElementById("raw-count"),
    rawGrid: document.getElementById("raw-grid"),
    exportRawBtn: document.getElementById("export-raw-btn"),
    selectedCount: document.getElementById("selected-count"),
    modal: document.getElementById("detail-modal"),
    modalBackdrop: document.getElementById("modal-backdrop"),
    modalClose: document.getElementById("modal-close"),
    modalTitle: document.getElementById("modal-title"),
    modalEmail: document.getElementById("modal-email"),
    modalBody: document.getElementById("modal-body"),
    rawDeptSummary: document.getElementById("raw-dept-summary"),
    kpiFollowupsAvailable: document.getElementById("kpi-followups-available"),
    extractAvailableCount: document.getElementById("extract-available-count"),
    extractStart: document.getElementById("extract-start"),
    extractEnd: document.getElementById("extract-end"),
    extractSliceBtn: document.getElementById("extract-slice-btn"),
    extractOutputText: document.getElementById("extract-output-text"),
    extractCopyBtn: document.getElementById("extract-copy-btn"),
    extractJsonInput: document.getElementById("extract-json-input"),
    extractPreviewBtn: document.getElementById("extract-preview-btn"),
    extractInsertBtn: document.getElementById("extract-insert-btn"),
    extractPreviewSection: document.getElementById("extract-preview-section"),
    extractPreviewCount: document.getElementById("extract-preview-count"),
    extractPreviewList: document.getElementById("extract-preview-list"),
    extractClearPreviewBtn: document.getElementById(
      "extract-clear-preview-btn",
    ),

    sendReadyCount: document.getElementById("send-ready-count"),
    sendRunKaggleBtn: document.getElementById("send-run-kaggle-btn"),
    sendCheckStatusBtn: document.getElementById("send-check-status-btn"),
    sendFetchOutputBtn: document.getElementById("send-fetch-output-btn"),
    sendKaggleStatus: document.getElementById("send-kaggle-status"),
    sendOutputLog: document.getElementById("send-output-log"),

    followupAvailableCount: document.getElementById("followup-available-count"),
    btnExtractFollowup: document.getElementById("btn-extract-followup"),
    followupStatus: document.getElementById("followup-status"),
    followupTableBody: document.getElementById("followup-table-body"),

    gmailSyncDays: document.getElementById("gmail-sync-days"),
    btnGmailSync: document.getElementById("btn-gmail-sync"),
    gmailSyncStatus: document.getElementById("gmail-sync-status"),
    gmailResponsesTbody: document.getElementById("gmail-responses-tbody"),
    respFilterType: document.getElementById("resp-filter-type"),
    respFilterSaved: document.getElementById("resp-filter-saved"),
    respFilterDays: document.getElementById("resp-filter-days"),
    responsesCount: document.getElementById("responses-count"),

    sidebar: document.querySelector(".sidebar"),
    sidebarToggle: document.getElementById("sidebar-toggle"),
    sidebarBackdrop: document.getElementById("sidebar-backdrop"),
  };

  let toastTimer = null;

  // ==================== FOLLOW UP ====================
  let followupQueue = [];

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

  async function loadFollowupQueue() {
    try {
      const [queueRes, countRes] = await Promise.all([
        fetch(`${API_BASE}/api/followup`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/followup/eligible-count`, { cache: "no-store" }),
      ]);

      if (!queueRes.ok) throw new Error(`HTTP ${queueRes.status}`);
      const rows = await queueRes.json();
      followupQueue = Array.isArray(rows) ? rows : [];
      renderFollowupTable(followupQueue);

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

      return followupQueue;
    } catch {
      followupQueue = [];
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

  async function handleExtractFollowup() {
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

  if (els.btnExtractFollowup) {
    els.btnExtractFollowup.addEventListener("click", handleExtractFollowup);
  }

  // ==================== RESPONSES & GMAIL SYNC ====================
  let allResponses = [];
  let syncPollTimer = null;

  function renderResponsesTable() {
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

    const filtered = allResponses.filter((r) => {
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
      els.responsesCount.textContent = `Showing ${filtered.length} of ${allResponses.length}`;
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
            const target = allResponses.find(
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

  async function loadGmailResponses() {
    if (!els.gmailResponsesTbody) return;
    try {
      const res = await fetch(`${API_BASE}/api/gmail/responses`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      allResponses = Array.isArray(rows) ? rows : [];
      renderResponsesTable();
    } catch (err) {
      els.gmailResponsesTbody.innerHTML = `<tr><td colspan="7">Error loading responses: ${escapeHtml(err.message)}</td></tr>`;
    }
  }

  function startSyncPolling() {
    stopSyncPolling();
    syncPollTimer = setInterval(async () => {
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
    if (syncPollTimer) {
      clearInterval(syncPollTimer);
      syncPollTimer = null;
    }
  }

  async function handleGmailSync() {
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
      showToast(
        `Sync done | Checked: ${data.checked}, Replied: ${data.replied}`,
      );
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

  if (els.btnGmailSync) {
    els.btnGmailSync.addEventListener("click", handleGmailSync);
  }
  if (els.respFilterType) {
    els.respFilterType.addEventListener("change", renderResponsesTable);
  }
  if (els.respFilterSaved) {
    els.respFilterSaved.addEventListener("change", renderResponsesTable);
  }
  if (els.respFilterDays) {
    els.respFilterDays.addEventListener("change", renderResponsesTable);
  }

  function showToast(message, isError = false) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.toggle("error", isError);
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), 3500);
  }

  function showConfirm({
    title,
    message,
    confirmText = "Confirm",
    isDanger = false,
  }) {
    return new Promise((resolve) => {
      const modal = document.getElementById("confirm-modal");
      const titleEl = document.getElementById("confirm-title");
      const msgEl = document.getElementById("confirm-message");
      const okBtn = document.getElementById("confirm-ok");
      const cancelBtn = document.getElementById("confirm-cancel");
      const closeBtn = document.getElementById("confirm-close");
      const backdrop = document.getElementById("confirm-backdrop");

      if (!modal || !titleEl || !msgEl || !okBtn) {
        resolve(window.confirm(message));
        return;
      }

      titleEl.textContent = title;
      msgEl.textContent = message;
      okBtn.textContent = confirmText;
      okBtn.className = isDanger ? "danger-btn" 
