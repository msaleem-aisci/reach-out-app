
(() => {
  // For local testing use http://127.0.0.1:8000
  // For Render deployment change to https://outeach.onrender.com (no trailing slash)
  const API_BASE = "https://outeach.onrender.com";
  const DEFAULT_JSON_URL = `${API_BASE}/api/db`;
  const raw_prof = `${API_BASE}/api/raw`;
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

You are an academic research assistant helping a computer science graduate find potential MS or PhD supervisors and write concise, personalized research alignment paragraphs.

I will give you a list of professors with their name, email address, and unverified research areas(if possible).

Your job is to research each professor, find their relevant papers(projects), verify their actual work, pick the strongest genuine match with my projects, and return ONLY a valid JSON array.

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

Super important Note: Please return a valid and correct json format code. (Not json in text format) - give me this json in code box.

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
  const scrollTopBtn = document.getElementById("scroll-top-btn");
  if (scrollTopBtn) {
    window.addEventListener("scroll", () => {
      scrollTopBtn.classList.toggle("hidden", window.scrollY < 300);
    });

    scrollTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
  const HIGHLIGHT_KEYWORDS = [

    // ==========================================
    // 1. Core AI, ML & Deep Learning
    // ==========================================
    "artificial intelligence", "AI", "ai",
    "machine learning",
    "deep learning",
    "neural network",
    "neural networks",
    "deep neural networks",
    "convolutional neural networks",
    "graph neural networks",
    "recurrent neural networks",
    "generative adversarial networks",
    "generative ai",
    "generative models",
    "diffusion models",
    "transformer",
    "transformers",
    "foundation models",
    "large language models",
    "self-supervised learning",
    "semi-supervised learning",
    "unsupervised learning",
    "representation learning",
    "contrastive learning",
    "transfer learning",
    "domain adaptation",
    "domain generalization",
    "few-shot learning",
    "weakly supervised learning",
    "multimodal learning",
    "explainable ai",
    "explainable artificial intelligence",
    "reinforcement learning",
    "federated learning",
    "geometric deep learning",
    "probabilistic machine learning",
    "ai for science",
    "scientific machine learning",
    "physics-informed neural networks",
    "deep generative models", "Natural Language Processing", "Computing", "Medical Informatics", "computer", "big data analytics", "big data", "software engineering",

    // ==========================================
    // 2. Computer Vision & Image Analysis
    // ==========================================
    "computer vision",
    "image analysis",
    "image processing",
    "image segmentation",
    "semantic segmentation",
    "instance segmentation",
    "3d segmentation",
    "3d image segmentation",
    "volumetric segmentation",
    "volumetric imaging",
    "volumetric image analysis",
    "3d image analysis",
    "3d computer vision",
    "3d reconstruction",
    "3d modeling",
    "3d modelling",
    "image registration",
    "image reconstruction",
    "image enhancement",
    "image restoration",
    "image classification",
    "image recognition",
    "visual recognition",
    "object detection",
    "visual learning",
    "visual computing",
    "visual representation learning",
    "image feature extraction",
    "neural","neural",
    "computational imaging",
    "computational photography",
    "video analysis",
    "video understanding",
    "spatiotemporal learning",

    // ==========================================
    // 3. Medical & Biomedical Imaging
    // ==========================================
    "medical imaging", "imaging",
    "biological imaging",
    "bioimaging",
    "medical image analysis",
    "biomedical image analysis",
    "medical image segmentation", "segmentation",
    "biomedical image segmentation",
    "medical image processing",
    "medical image computing",
    "medical image registration",
    "medical image reconstruction",
    "computer-aided diagnosis",
    "computer aided diagnosis",
    "ai in healthcare",
    "ai for healthcare",
    "artificial intelligence in healthcare",
    "machine learning in healthcare",
    "deep learning in healthcare",
    "clinical ai",
    "radiomics",
    "radiogenomics",
    "radiology",
    "digital pathology",
    "computational pathology",
    "histopathology",
    "histological image analysis",
    "neuroimaging",
    "mri analysis", "MRI", 
    "fmri",
    "pet imaging",
    "ct imaging",
    "ultrasound imaging",
    "optical imaging",
    "molecular imaging",
    "image-guided intervention",

    // ==========================================
    // 4. Microscopy & Cellular Imaging
    // ==========================================
    "electron microscopy", "Fluorescence",
    "volume electron microscopy",
    "volume em",
    "cryo-electron microscopy",
    "cryo-em",
    "cryo electron microscopy",
    "cryo-electron tomography",
    "electron tomography",
    "serial block-face microscopy",
    "serial section microscopy",
    "focused ion beam microscopy",
    "fib-sem",
    "sem imaging",
    "microscopy",
    "microscopy image analysis",
    "microscopy image processing",
    "fluorescence microscopy",
    "live-cell imaging",
    "live cell imaging",
    "light-sheet microscopy",
    "confocal microscopy",
    "super-resolution microscopy",
    "high-content imaging",
    "cellular imaging",
    "cell imaging",
    "cell segmentation",
    "cell detection",
    "cell tracking",
    "organelle segmentation",
    "organelle detection",
    "organelle morphology",
    "organelle",
    "subcellular imaging",
    "subcellular structures",
    "subcellular segmentation",
    "mitochondrial segmentation",
    "connectomics",
    "computational microscopy",

    // ==========================================
    // 5. Computational Biology & Bioinformatics
    // ==========================================
    "computational biology",
    "bioinformatics",
    "computational bioinformatics",
    "systems biology",
    "computational systems biology",
    "computational cell biology",
    "quantitative biology",
    "mathematical biology",
    "biological data science",
    "biomedical data science",
    "biomedical informatics",
    "biological data analysis",
    "computational genomics",
    "genomics",
    "genomic data analysis",
    "transcriptomics",
    "single-cell analysis",
    "single-cell sequencing",
    "single-cell transcriptomics",
    "spatial transcriptomics",
    "proteomics",
    "computational proteomics",
    "metabolomics",
    "computational neuroscience",
    "neural computation",
    "computational chemistry",
    "molecular modeling",
    "molecular modelling",
    "molecular dynamics",
    "computational drug discovery",
    "drug discovery",
    "protein structure prediction",
    "protein design",
    "protein modeling",
    "protein modelling",
    "biological networks",
    "gene regulatory networks",
    "network biology",
    "network medicine",
    "computational medicine",
    "precision medicine",
    "personalized medicine",
    "biological modeling",
    "biological modelling",
    "biophysical modeling",
    "biophysical modelling",

    // ==========================================
    // 6. Cell Biology, Aging & Disease
    // ==========================================
   "computational",
    "computational oncology",
  
    "neuroscience",
    "brain imaging",
    "brain mapping",
    "brain connectivity",
    "neural imaging",

    // ==========================================
    // 7. Scientific Computing & Mathematical AI
    // ==========================================
    "scientific computing",
    "high performance computing",
    "high-performance computing",
    "hpc",
    "parallel computing",
    "distributed computing",
    "gpu computing",
    "gpu acceleration",
    "computational modeling",
    "computational modelling",
    "computational methods",
    "numerical modeling",
    "numerical modelling",
    "numerical simulation",
    "scientific machine learning",
    "computational mathematics",
    "optimization algorithms",
    "mathematical optimization",
    "inverse problems",
    "graph learning",
    "graph representation learning",
    "graph neural networks",
    "complex networks",
    "topological data analysis",
    "geometric deep learning",
    "differentiable programming",
    "differentiable simulation",

    // ==========================================
    // 8. Data Science & Signal Processing
    // ==========================================
    "data science",
    "data mining",
    "statistical learning",
    "statistical machine learning",
    "predictive modeling",
    "predictive modelling",
    "pattern recognition",
    "signal processing",
    "biomedical signal processing",
    "medical signal processing",
    "neural signal processing",
    "time series analysis",
    "time series forecasting",
    "time series prediction",
    "sequence modeling",
    "sequence modelling",
    "anomaly detection",
    "multimodal data fusion",
    "feature learning",
    "clinical informatics",
    "health informatics",
    "electronic health records",
    "clinical decision support",

    // ==========================================
    // 9. Agricultural & Environmental AI
    // ==========================================
    "precision agriculture",
    "agricultural ai",
    "agricultural machine learning",
    "agricultural computer vision",
    "agricultural image analysis",
    "plant phenotyping",
    "plant disease detection",
    "crop disease detection",
    "crop monitoring",
    "plant imaging",
    "remote sensing",
    "hyperspectral imaging",
    "multispectral imaging",
    "environmental informatics",
    "ecological modeling",
    "ecological modelling",


    // Others
    "functional genomic data",
    "scientific computation",
    "Biomedical Engineering",
    "medical informatics", 
    "bioinformatic prediction", 
    "informatics", "data science", "Computation and simulation"
    

];

  function isMatchingArea(areaText) {
    const lower = String(areaText || "").toLowerCase();
    return HIGHLIGHT_KEYWORDS.some((kw) => lower.includes(kw));
  }

  // ==================== RETRY & SELECTION HELPERS ====================

  async function fetchWithRetry(url, options = {}, maxRetries = 3, baseDelayMs = 1500) {
    let lastError;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const res = await fetch(url, options);
        const data = await res.json();

        if (!res.ok || !data.ok) {
          const msg = data.detail || `HTTP ${res.status}`;
          if (res.status >= 400 && res.status < 500) {
            const clientErr = new Error(msg);
            clientErr.noRetry = true;
            throw clientErr;
          }
          throw new Error(msg);
        }

        return data;
      } catch (err) {
        lastError = err;
        if (err.noRetry) throw err;
        if (attempt < maxRetries) {
          const waitMs = baseDelayMs * Math.pow(2, attempt - 1);
          showToast(
            `Attempt ${attempt} failed. Retrying in ${(waitMs / 1000).toFixed(1)}s...`,
          );
          await new Promise((r) => setTimeout(r, waitMs));
        }
      }
    }

    throw lastError;
  }

  function saveRawSelection() {
    if (!currentUnivSlug) return;
    sessionStorage.setItem(
      `selected_raw_${currentUnivSlug}`,
      JSON.stringify(Array.from(selectedRawIds)),
    );
  }

  function restoreRawSelection(slug) {
    try {
      const saved = JSON.parse(
        sessionStorage.getItem(`selected_raw_${slug}`) || "[]",
      );
      selectedRawIds = new Set(Array.isArray(saved) ? saved : []);
    } catch {
      selectedRawIds = new Set();
    }
  }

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
      okBtn.className = isDanger ? "danger-btn" : "primary-btn";

      const cleanup = (result) => {
        modal.classList.add("hidden");
        okBtn.removeEventListener("click", onOk);
        cancelBtn?.removeEventListener("click", onCancel);
        closeBtn?.removeEventListener("click", onCancel);
        backdrop?.removeEventListener("click", onCancel);
        resolve(result);
      };

      const onOk = () => cleanup(true);
      const onCancel = () => cleanup(false);

      okBtn.addEventListener("click", onOk);
      cancelBtn?.addEventListener("click", onCancel);
      closeBtn?.addEventListener("click", onCancel);
      backdrop?.addEventListener("click", onCancel);
      modal.classList.remove("hidden");
    });
  }

  function showError(msg) {
    if (!els.errorBanner) return;
    els.errorBanner.textContent = msg;
    els.errorBanner.classList.remove("hidden");
  }

  function clearError() {
    if (!els.errorBanner) return;
    els.errorBanner.classList.add("hidden");
    els.errorBanner.textContent = "";
  }

  function parseDateStr(value) {
    if (!value) return null;
    const raw = String(value).trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
    const d = new Date(`${raw}T00:00:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function formatDateISO(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  function stripHtml(text) {
    if (!text) return "";
    const div = document.createElement("div");
    div.innerHTML = String(text);
    return div.textContent || div.innerText || "";
  }

  function parseResearchAreas(val) {
    if (!val) return [];
    if (Array.isArray(val)) {
      return val.map((x) => String(x).trim()).filter(Boolean);
    }
    return String(val)
      .split(/[,|;\n]+/)
      .map((x) => x.trim())
      .filter(Boolean);
  }

  function normalizeRow(row) {
    const respNum = Number(row.response) === 1 ? 1 : 0;
    const fuNum = Number(row["follow up"]) === 1 ? 1 : 0;
    return {
      id: String(row.id ?? ""),
      name: row.Name || row.name || "",
      lastName: row["last name"] || "",
      email: row.Email || row.email || "",
      areas: row["research areas"] || "",
      subject: row.subject || "",
      body1: row.body1 || "",
      body2: row["body 2"] || "",
      department: row.department || "",
      sentDate: (row["sent date"] || "").trim().slice(0, 10),
      followUpDate: (row["follow up date"] || "").trim().slice(0, 10),
      followUp: fuNum,
      response: respNum,
      responseType: (row.response_type || "").trim().toLowerCase(),
      responseDate: (row.response_date || "").trim().slice(0, 10),
      createdAt: row.created_at || "",
      updatedAt: row.updated_at || "",
    };
  }

  function getReferenceDate(rows) {
    let maxDate = null;
    for (const r of rows) {
      const d = parseDateStr(r.sentDate);
      if (d && (!maxDate || d > maxDate)) {
        maxDate = d;
      }
    }
    return maxDate || new Date();
  }

  function filterByDays(rows, daysValue) {
    if (daysValue === "all") return rows;
    const days = Number(daysValue);
    const refDate = getReferenceDate(rows);
    const cutoff = new Date(refDate);
    cutoff.setDate(refDate.getDate() - (days - 1));
    return rows.filter((r) => {
      const d = parseDateStr(r.sentDate);
      return d && d >= cutoff && d <= refDate;
    });
  }

  function updateKPIs(windowRows) {
    const totalSent = windowRows.filter((r) => r.sentDate).length;
    const followups = windowRows.filter((r) => r.followUp === 1).length;
    const responses = windowRows.filter((r) => r.response === 1).length;
    const positive = windowRows.filter(
      (r) => r.response === 1 && r.responseType === "positive",
    ).length;
    const rate =
      totalSent > 0 ? ((responses / totalSent) * 100).toFixed(1) : "0.0";

    if (els.kpiSent) els.kpiSent.textContent = String(totalSent);
    if (els.kpiSentNote) {
      els.kpiSentNote.textContent =
        selectedDays === "all"
          ? `Across ${allProfessors.length} total records`
          : `Last ${selectedDays} day${selectedDays === "1" ? "" : "s"}`;
    }
    if (els.kpiFollowups) els.kpiFollowups.textContent = String(followups);
    if (els.kpiFollowupsNote)
      els.kpiFollowupsNote.textContent = "In selected timeframe";
    if (els.kpiResponses) els.kpiResponses.textContent = String(responses);
    if (els.kpiResponseRate)
      els.kpiResponseRate.textContent = `${rate}% response rate`;
    if (els.kpiPositive) els.kpiPositive.textContent = String(positive);
  }

  function renderTimelineChart(windowRows) {
    const canvas = document.getElementById("timeline-chart");
    if (!canvas) return;

    const countsByDate = {};
    for (const r of windowRows) {
      if (!r.sentDate) continue;
      if (!countsByDate[r.sentDate]) {
        countsByDate[r.sentDate] = { sent: 0, responses: 0, followups: 0 };
      }
      countsByDate[r.sentDate].sent += 1;
      if (r.response === 1) countsByDate[r.sentDate].responses += 1;
      if (r.followUp === 1) countsByDate[r.sentDate].followups += 1;
    }

    let labels = [];
    if (selectedDays === "all") {
      labels = Object.keys(countsByDate).sort();
    } else {
      const days = Number(selectedDays);
      const refDate = getReferenceDate(allProfessors);
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(refDate);
        d.setDate(refDate.getDate() - i);
        labels.push(formatDateISO(d));
      }
    }

    if (els.timelineMeta) {
      els.timelineMeta.textContent =
        selectedDays === "all"
          ? "All recorded dates"
          : `Last ${selectedDays} day${selectedDays === "1" ? "" : "s"}`;
    }

    if (timelineChart) timelineChart.destroy();
    timelineChart = new Chart(canvas, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Sent",
            data: labels.map((d) => countsByDate[d]?.sent || 0),
            backgroundColor: "#154d92",
            borderRadius: 4,
          },
          {
            label: "Follow-Ups",
            data: labels.map((d) => countsByDate[d]?.followups || 0),
            backgroundColor: "#d97706",
            borderRadius: 4,
          },
          {
            label: "Responses",
            data: labels.map((d) => countsByDate[d]?.responses || 0),
            backgroundColor: "#0f766e",
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "top" } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      },
    });
  }

  function renderRateChart(windowRows) {
    const canvas = document.getElementById("rate-chart");
    if (!canvas) return;

    const countsByDate = {};
    for (const r of windowRows) {
      if (!r.sentDate) continue;
      if (!countsByDate[r.sentDate]) {
        countsByDate[r.sentDate] = { sent: 0, responses: 0 };
      }
      countsByDate[r.sentDate].sent += 1;
      if (r.response === 1) countsByDate[r.sentDate].responses += 1;
    }

    let labels = [];
    if (selectedDays === "all") {
      labels = Object.keys(countsByDate).sort();
    } else {
      const days = Number(selectedDays);
      const refDate = getReferenceDate(allProfessors);
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(refDate);
        d.setDate(refDate.getDate() - i);
        labels.push(formatDateISO(d));
      }
    }

    const rateData = labels.map((d) => {
      const sent = countsByDate[d]?.sent || 0;
      const resp = countsByDate[d]?.responses || 0;
      return sent > 0 ? Number(((resp / sent) * 100).toFixed(1)) : 0;
    });

    if (els.rateMeta) {
      els.rateMeta.textContent =
        selectedDays === "all"
          ? "All recorded dates"
          : `Last ${selectedDays} day${selectedDays === "1" ? "" : "s"}`;
    }

    const isMobile = window.innerWidth < 640;

    if (rateChart) rateChart.destroy();
    rateChart = new Chart(canvas, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Response Rate (%)",
            data: rateData,
            borderColor: "#4d71ca",
            backgroundColor: "rgba(77, 113, 202, 0.12)",
            pointBackgroundColor: "#4d71ca",
            pointBorderColor: "#4d71ca",
            fill: true,
            tension: 0.25,
            pointRadius: isMobile ? 2 : 3,
            pointHoverRadius: isMobile ? 4 : 5,
            borderWidth: isMobile ? 1.5 : 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "top" },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const d = labels[ctx.dataIndex];
                const sent = countsByDate[d]?.sent || 0;
                const resp = countsByDate[d]?.responses || 0;
                return `${ctx.parsed.y}% (${resp}/${sent})`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            ticks: { callback: (v) => `${v}%` },
          },
        },
      },
    });
  }

  function renderTypesChart(windowRows) {
    const canvas = document.getElementById("types-chart");
    if (!canvas) return;

    const typeCounts = {};
    for (const r of windowRows) {
      if (r.response !== 1) continue;
      const key = r.responseType || "unclear";
      typeCounts[key] = (typeCounts[key] || 0) + 1;
    }

    const labels = Object.keys(typeCounts);
    const data = labels.map((k) => typeCounts[k]);
    const colorMap = {
      positive: "#16a34a",
      generic: "#2563eb",
      neutral: "#3b82f6",
      question: "#d97706",
      rejection: "#dc2626",
      out_of_office: "#7c3aed",
      unclear: "#64748b",
    };

    const total = data.reduce((a, b) => a + b, 0);
    if (els.typesMeta) {
      els.typesMeta.textContent = `${total} response${total === 1 ? "" : "s"}`;
    }

    if (typesChart) typesChart.destroy();
    typesChart = new Chart(canvas, {
      type: "doughnut",
      data: {
        labels: labels.length
          ? labels.map((l) => l.charAt(0).toUpperCase() + l.slice(1))
          : ["No responses"],
        datasets: [
          {
            data: data.length ? data : [1],
            backgroundColor: labels.length
              ? labels.map((l) => colorMap[l] || "#94a3b8")
              : ["#e2e8f0"],
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "bottom" } },
      },
    });
  }

  function getResponseBadge(row) {
    if (row.response !== 1) {
      return '<span class="badge badge-none">No Reply</span>';
    }
    const type = row.responseType || "unclear";
    const cls = ["positive", "question", "generic", "rejection", "out_of_office", "unclear"].includes(type)
      ? `badge-${type}`
      : "badge-unclear";
    return `<span class="badge ${cls}">${escapeHtml(type)}</span>`;
  }

  function renderTable(windowRows) {
    if (!els.tbody) return;
    const query = (els.searchInput?.value || "").trim().toLowerCase();
    const typeVal = els.typeFilter?.value || "all";
    const fuVal = els.followupFilter?.value || "all";

    const filtered = windowRows.filter((r) => {
      if (typeVal === "has_response" && r.response !== 1) return false;
      if (typeVal === "no_response" && r.response === 1) return false;
      if (
        !["all", "has_response", "no_response"].includes(typeVal) &&
        (r.response !== 1 || (r.responseType || "unclear") !== typeVal)
      ) {
        return false;
      }
      if (fuVal === "sent" && r.followUp !== 1) return false;
      if (fuVal === "pending" && r.followUp === 1) return false;
      if (query) {
        const hay = [
          r.name,
          r.email,
          r.department,
          r.subject,
          r.areas,
          r.responseType,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const startIdx = (currentPage - 1) * PAGE_SIZE;
    const pageRows = filtered.slice(startIdx, startIdx + PAGE_SIZE);
    const showingStart = filtered.length === 0 ? 0 : startIdx + 1;
    const showingEnd = Math.min(startIdx + PAGE_SIZE, filtered.length);

    if (els.tableCount) {
      els.tableCount.textContent = `Showing ${showingStart}-${showingEnd} of ${filtered.length} filtered (${windowRows.length} in window)`;
    }
    if (els.paginationInfo) {
      els.paginationInfo.textContent = `Page ${currentPage} of ${totalPages}`;
    }
    if (els.pagePrev) els.pagePrev.disabled = currentPage <= 1;
    if (els.pageNext) els.pageNext.disabled = currentPage >= totalPages;

    els.tbody.innerHTML = pageRows
      .map(
        (r) => `
      <tr>
        <td>${escapeHtml(r.id)}</td>
        <td><strong>${escapeHtml(r.name || r.lastName || "-")}</strong></td>
        <td>${escapeHtml(r.email || "-")}</td>
        <td>${escapeHtml(r.department || "-")}</td>
        <td>${escapeHtml(r.subject || "-")}</td>
        <td>${escapeHtml(r.sentDate || "-")}</td>
        <td>${
          r.followUp === 1
            ? `<span class="badge badge-followup">${escapeHtml(r.followUpDate || "Sent")}</span>`
            : '<span class="badge badge-none">-</span>'
        }</td>
        <td>${getResponseBadge(r)}</td>
        <td><button type="button" class="view-btn" data-id="${escapeHtml(r.id)}">View</button></td>
      </tr>`,
      )
      .join("");
  }

  // ==================== RAW PROFESSORS (FASTAPI) ====================

  function mapRawRow(r, idx, univSlug) {
    return {
      ...r,
      _rawId: String(r.id ?? `${univSlug}_${idx}`),
      _name: r["Professor Name"] || r.Name || r.name || "",
      _email: r["Prof. Email"] || r.Email || r.email || "",
      _dept: r.Department || r.department || "",
      _areas: r["Research Areas"] || r["research areas"] || "",
      _univId: univSlug,
    };
  }

  function renderUnivDropdown(selectedSlug = "") {
    if (els.univSelect) {
      els.univSelect.innerHTML =
        '<option value="">-- Select University --</option>' +
        universitiesMeta
          .map((u) => {
            const tag = u.slug === lastUniversity ? " (Last used)" : "";
            return `<option value="${escapeHtml(u.slug)}">${escapeHtml(u.slug)} (${u.count})${tag}</option>`;
          })
          .join("");

      if (
        selectedSlug &&
        universitiesMeta.some((u) => u.slug === selectedSlug)
      ) {
        els.univSelect.value = selectedSlug;
      }
    }

    const total = universitiesMeta.reduce((acc, u) => acc + (u.count || 0), 0);
    if (els.sidebarRawStatus) {
      els.sidebarRawStatus.textContent = `API: ${universitiesMeta.length} univs (${total} rows)`;
    }
  }

  async function fetchUniversitiesList() {
    clearError();
    try {
      const [univRes, stateRes] = await Promise.all([
        fetch(`${API_BASE}/api/universities`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/state`, { cache: "no-store" }),
      ]);
      if (!univRes.ok) throw new Error(`HTTP ${univRes.status}`);
      const univData = await univRes.json();
      universitiesMeta = univData.universities || [];

      if (stateRes.ok) {
        const stateData = await stateRes.json();
        lastUniversity = stateData.last_university || "";
      }

      renderUnivDropdown(currentUnivSlug);

      const total = universitiesMeta.reduce(
        (acc, u) => acc + (u.count || 0),
        0,
      );
      const lastTag = lastUniversity ? ` | Last used: ${lastUniversity}` : "";
      if (els.rawStatus) {
        els.rawStatus.textContent = `Connected to API (${universitiesMeta.length} universities, ${total} professors)${lastTag}`;
      }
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

  async function loadUniversityProfessors(slug) {
    currentUnivSlug = slug;
    restoreRawSelection(slug);
    updateRawSelectedCount();

    if (!slug) {
      rawProfessors = [];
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
      rawProfessors = rows.map((r, idx) => mapRawRow(r, idx, slug));
      if (els.rawStatus) {
        els.rawStatus.textContent = `Loaded ${slug}.json (${rawProfessors.length} professors)`;
      }
      renderRawGrid();
    } catch (err) {
      rawProfessors = [];
      showError(`Could not load ${slug}.json: ${err.message}`);
      renderRawGrid();
    }
  }

  function updateLocalUnivCount(slug, newCount) {
    const entry = universitiesMeta.find((u) => u.slug === slug);
    if (entry) entry.count = newCount;
    renderUnivDropdown(slug);
  }

  function getFilteredRawRows() {
    if (!currentUnivSlug) return [];
    const query = (els.rawSearch?.value || "").trim().toLowerCase();
    return rawProfessors.filter((r) => {
      if (!query) return true;
      return [r._name, r._email, r._dept, r._areas]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }

  function renderRawGrid() {
    if (!els.rawGrid) return;
    const rows = getFilteredRawRows();
    if (els.rawUnivTitle) {
      els.rawUnivTitle.textContent = currentUnivSlug
        ? `${currentUnivSlug}.json`
        : "Select a university";
    }
    if (els.rawCount) {
      els.rawCount.textContent = `${rows.length} professor${rows.length === 1 ? "" : "s"}`;
    }

    if (!currentUnivSlug) {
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
        selectedRawIds.has(r._rawId),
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
          selectedRawIds.has(r._rawId),
        ).length;

        const cardsHtml = deptRows
          .map((r) => {
            const isSel = selectedRawIds.has(r._rawId);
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

  function updateRawSelectedCount() {
    const n = selectedRawIds.size;
    if (els.selectedCount) els.selectedCount.textContent = String(n);
    if (els.exportRawBtn) els.exportRawBtn.disabled = n === 0;
  }

  async function deleteRawProfessor(target) {
    if (!currentUnivSlug || !target) return;

    const confirmed = await showConfirm({
      title: "Delete Professor",
      message: `Delete "${target._name || target._email}" from ${currentUnivSlug}.json?`,
      confirmText: "Delete",
      isDanger: true,
    });
    if (!confirmed) return;

    clearError();
    try {
      const data = await fetchWithRetry(
        `${API_BASE}/api/universities/${encodeURIComponent(currentUnivSlug)}/delete`,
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

      selectedRawIds.delete(target._rawId);
      saveRawSelection();
      rawProfessors = rawProfessors.filter((r) => r._rawId !== target._rawId);
      updateLocalUnivCount(currentUnivSlug, data.remaining);
      renderRawGrid();
      showToast(
        `Deleted "${target._name || target._email}" from ${currentUnivSlug}.json`,
      );
    } catch (err) {
      showError(`Delete failed: ${err.message}`);
      showToast(`Delete failed: ${err.message}`, true);
    }
  }

  async function extractSelectedToRaw() {
    if (!currentUnivSlug || !selectedRawIds.size) return;

    const pickedRows = rawProfessors.filter((r) => selectedRawIds.has(r._rawId));
    const total = pickedRows.length;
    const BATCH_SIZE = 5;
    const totalBatches = Math.ceil(total / BATCH_SIZE);

    const confirmed = await showConfirm({
      title: "Extract to raw_queue",
      message: `Extract ${total} professor(s) in ${totalBatches} batch(es) of ${BATCH_SIZE} and remove them from ${currentUnivSlug}?`,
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
          `${API_BASE}/api/universities/${encodeURIComponent(currentUnivSlug)}/extract`,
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

        // Remove only the succeeded batch from UI and selection
        rawProfessors = rawProfessors.filter((r) => !batchIds.has(r._rawId));
        batchIds.forEach((id) => selectedRawIds.delete(id));
        saveRawSelection();
        updateLocalUnivCount(currentUnivSlug, lastRemaining);
        renderRawGrid();
      }

      lastUniversity = currentUnivSlug;
      sessionStorage.removeItem(`selected_raw_${currentUnivSlug}`);
      showToast(
        `Done! Added ${totalAppended} to raw_queue (total: ${lastRawTotal}). Removed ${totalRemoved} from ${currentUnivSlug}.`,
      );
    } catch (err) {
      showError(
        `Extract stopped: ${err.message}. Already-completed batches were saved; click Extract again to retry the remaining ones.`,
      );
      showToast(`Extract failed: ${err.message}`, true);
      updateRawSelectedCount();
    }
  }

  // ==================== SEND / DRAFTER (KAGGLE) ====================

  async function fetchLiveLogs() {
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

  function startLiveLogPolling() {
    stopLiveLogPolling();
    fetchLiveLogs();
    liveLogTimer = setInterval(fetchLiveLogs, 3000);
  }

  function stopLiveLogPolling() {
    if (liveLogTimer) {
      clearInterval(liveLogTimer);
      liveLogTimer = null;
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

  async function runKaggleNotebook() {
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

  async function checkKaggleStatus() {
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

  async function fetchKaggleOutput() {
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

  // ==================== EXTRACT PROFESSORS ====================

  async function loadRawQueue() {
    try {
      const res = await fetch(raw_prof, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      rawQueueProfessors = Array.isArray(data)
        ? data
        : Array.isArray(data.professors)
          ? data.professors
          : [];
    } catch {
      rawQueueProfessors = [];
    }
    if (els.extractAvailableCount) {
      els.extractAvailableCount.textContent = String(rawQueueProfessors.length);
    }
  }

  async function loadReadyQueue() {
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

  function handleExtractSlice() {
    const start = Math.max(0, Number(els.extractStart?.value) || 0);
    const end = Math.max(start, Number(els.extractEnd?.value) || start);
    const sliced = rawQueueProfessors.slice(start, end);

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

  async function handleCopyExtractText() {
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

  function renderExtractPreview() {
    if (els.extractPreviewCount) {
      els.extractPreviewCount.textContent = String(previewProfessors.length);
    }
    if (!previewProfessors.length) {
      els.extractPreviewSection?.classList.add("hidden");
      if (els.extractPreviewList) els.extractPreviewList.innerHTML = "";
      if (els.extractInsertBtn) els.extractInsertBtn.disabled = true;
      return;
    }

    els.extractPreviewSection?.classList.remove("hidden");
    if (els.extractInsertBtn) els.extractInsertBtn.disabled = false;

    if (!els.extractPreviewList) return;
    els.extractPreviewList.innerHTML = previewProfessors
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

  function handlePreviewJson() {
    const rawText = (els.extractJsonInput?.value || "").trim();
    if (!rawText) {
      showToast("Paste JSON text first.", true);
      return;
    }
    try {
      const parsed = JSON.parse(rawText);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      previewProfessors = list.map((p) => ({
        ...p,
        body: Number(p.body) === 2 ? 2 : 1,
      }));
      renderExtractPreview();
      showToast(`Loaded ${previewProfessors.length} record(s) for preview.`);
    } catch (err) {
      showToast(`Invalid JSON: ${err.message}`, true);
    }
  }

  async function handleInsertPreview() {
    if (!previewProfessors.length) return;

    const confirmed = await showConfirm({
      title: "Insert to ready_queue",
      message: `Append ${previewProfessors.length} professor(s) into ready_queue and remove them from raw_queue?`,
      confirmText: "Insert",
      isDanger: false,
    });
    if (!confirmed) return;

    clearError();
    if (els.extractInsertBtn) els.extractInsertBtn.disabled = true;

    try {
      const payload = previewProfessors.map((p) => ({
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

      previewProfessors = [];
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

  function openModal(row) {
    if (!els.modal) return;
    if (els.modalTitle) {
      els.modalTitle.textContent =
        row.name || row.lastName || "Professor Details";
    }
    if (els.modalEmail) els.modalEmail.textContent = row.email || "";

    const items = [
      ["Department", row.department || "-"],
      ["Subject", row.subject || "-"],
      ["Sent Date", row.sentDate || "-"],
      [
        "Follow-Up",
        row.followUp === 1
          ? `Yes (${row.followUpDate || "date missing"})`
          : "No",
      ],
      [
        "Response",
        row.response === 1
          ? `${row.responseType || "unclear"} (${row.responseDate || "-"})`
          : "No response",
      ],
      ["Last Updated", row.updatedAt || row.createdAt || "-"],
    ];

    if (els.modalBody) {
      els.modalBody.innerHTML = `
      <div class="detail-grid">
        ${items
          .map(
            ([label, val]) => `
          <div class="detail-item">
            <div class="label">${escapeHtml(label)}</div>
            <div class="val">${escapeHtml(val)}</div>
          </div>`,
          )
          .join("")}
      </div>
      <div class="detail-item">
        <div class="label">Research Areas</div>
        <div class="val">${escapeHtml(row.areas || "-")}</div>
      </div>
      <div class="detail-item">
        <div class="label">Body 1</div>
        <div class="val">${escapeHtml(stripHtml(row.body1) || "-")}</div>
      </div>
      <div class="detail-item">
        <div class="label">Body 2</div>
        <div class="val">${escapeHtml(stripHtml(row.body2) || "-")}</div>
      </div>
    `;
    }
    els.modal.classList.remove("hidden");
  }

  function closeModal() {
    els.modal?.classList.add("hidden");
  }

  function refreshView() {
    const windowRows = filterByDays(allProfessors, selectedDays);
    updateKPIs(windowRows);
    renderTimelineChart(windowRows);
    renderRateChart(windowRows);
    renderTypesChart(windowRows);
    renderTable(windowRows);
  }

  function loadPayload(payload, sourceLabel) {
    clearError();
    const rawRows = payload?.tables?.professors || payload?.professors || [];
    allProfessors = rawRows.map(normalizeRow);
    currentPage = 1;
    const exported = payload?.exported_at
      ? payload.exported_at.replace("T", " ")
      : "unknown";
    if (els.lastUpdated) {
      els.lastUpdated.textContent = `Source: ${sourceLabel} | Exported: ${exported} | Total in DB: ${allProfessors.length}`;
    }
    if (els.sidebarDbStatus) {
      els.sidebarDbStatus.textContent = `db.json: ${allProfessors.length} rows`;
    }
    refreshView();
  }

  const PAGE_TO_HASH = {
    home: "#home",
    raw: "#raw_professors",
    extract: "#extract_professors",
    send: "#send",
    followup: "#followup",
    responses: "#responses",
  };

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
    )
      return "responses";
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

  async function init() {
    switchPage(getPageFromHash(), false);

    const loadDb = async () => {
      try {
        const res = await fetch(DEFAULT_JSON_URL, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        loadPayload(await res.json(), "Neon Postgres");
      } catch (err) {
        if (els.lastUpdated) {
          els.lastUpdated.textContent = "Waiting for database";
        }
        if (els.sidebarDbStatus) {
          els.sidebarDbStatus.textContent = "DB: not loaded";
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

  // Mobile sidebar drawer toggle
  function closeMobileSidebar() {
    els.sidebar?.classList.remove("open");
    els.sidebarBackdrop?.classList.remove("open");
  }

  function toggleMobileSidebar() {
    els.sidebar?.classList.toggle("open");
    els.sidebarBackdrop?.classList.toggle("open");
  }

  if (els.sidebarToggle) {
    els.sidebarToggle.addEventListener("click", toggleMobileSidebar);
  }
  if (els.sidebarBackdrop) {
    els.sidebarBackdrop.addEventListener("click", closeMobileSidebar);
  }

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
    selectedDays = btn.dataset.days;
    currentPage = 1;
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
    currentPage = 1;
    refreshView();
  });
  els.typeFilter?.addEventListener("change", () => {
    currentPage = 1;
    refreshView();
  });
  els.followupFilter?.addEventListener("change", () => {
    currentPage = 1;
    refreshView();
  });

  els.pagePrev?.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage -= 1;
      renderTable(filterByDays(allProfessors, selectedDays));
    }
  });
  els.pageNext?.addEventListener("click", () => {
    currentPage += 1;
    renderTable(filterByDays(allProfessors, selectedDays));
  });

  els.tbody?.addEventListener("click", (e) => {
    const viewBtn = e.target.closest(".view-btn");
    if (!viewBtn) return;
    const row = allProfessors.find((r) => r.id === String(viewBtn.dataset.id));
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
      if (selectedRawIds.has(id)) selectedRawIds.delete(id);
      else selectedRawIds.add(id);
      saveRawSelection();
      renderRawGrid();
      return;
    }

    const delBtn = e.target.closest(".raw-delete-btn");
    if (delBtn) {
      const target = rawProfessors.find(
        (r) => r._rawId === delBtn.dataset.rawId,
      );
      if (target) deleteRawProfessor(target);
    }
  });
  els.rawSelectAll?.addEventListener("click", () => {
    getFilteredRawRows().forEach((r) => selectedRawIds.add(r._rawId));
    saveRawSelection();
    renderRawGrid();
  });
  els.rawClearSel?.addEventListener("click", () => {
    selectedRawIds.clear();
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

  init();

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
    previewProfessors = [];
    renderExtractPreview();
  });
  els.extractPreviewList?.addEventListener("input", (e) => {
    const el = e.target;
    const idx = Number(el.dataset.idx);
    const field = el.dataset.field;
    if (!Number.isNaN(idx) && field && previewProfessors[idx]) {
      previewProfessors[idx][field] =
        field === "body" ? Number(el.value) : el.value;
    }
  });
  els.extractPreviewList?.addEventListener("click", (e) => {
    const btn = e.target.closest(".extract-remove-card-btn");
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    previewProfessors.splice(idx, 1);
    renderExtractPreview();
  });
})();
