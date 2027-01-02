import { PAGE_SIZE } from "./config.js";
import { els } from "./dom.js";
import { state } from "./state.js";
import {
  clearError,
  escapeHtml,
  formatDateISO,
  parseDateStr,
  stripHtml,
} from "./utils.js";

export function normalizeRow(row) {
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

export function filterByDays(rows, daysValue) {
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
      state.selectedDays === "all"
        ? `Across ${state.allProfessors.length} total records`
        : `Last ${state.selectedDays} day${state.selectedDays === "1" ? "" : "s"}`;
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
  if (state.selectedDays === "all") {
    labels = Object.keys(countsByDate).sort();
  } else {
    const days = Number(state.selectedDays);
    const refDate = getReferenceDate(state.allProfessors);
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(refDate);
      d.setDate(refDate.getDate() - i);
      labels.push(formatDateISO(d));
    }
  }

  if (els.timelineMeta) {
    els.timelineMeta.textContent =
      state.selectedDays === "all"
        ? "All recorded dates"
        : `Last ${state.selectedDays} day${state.selectedDays === "1" ? "" : "s"}`;
  }

  if (state.timelineChart) state.timelineChart.destroy();
  state.timelineChart = new Chart(canvas, {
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
  if (state.selectedDays === "all") {
    labels = Object.keys(countsByDate).sort();
  } else {
    const days = Number(state.selectedDays);
    const refDate = getReferenceDate(state.allProfessors);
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
      state.selectedDays === "all"
        ? "All recorded dates"
        : `Last ${state.selectedDays} day${state.selectedDays === "1" ? "" : "s"}`;
  }

  const isMobile = window.innerWidth < 640;

  if (state.rateChart) state.rateChart.destroy();
  state.rateChart = new Chart(canvas, {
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

  if (state.typesChart) state.typesChart.destroy();
  state.typesChart = new Chart(canvas, {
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
  const cls = [
    "positive",
    "question",
    "generic",
    "rejection",
    "out_of_office",
    "unclear",
  ].includes(type)
    ? `badge-${type}`
    : "badge-unclear";
  return `<span class="badge ${cls}">${escapeHtml(type)}</span>`;
}

export function renderTable(windowRows) {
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
  if (state.currentPage > totalPages) state.currentPage = totalPages;
  if (state.currentPage < 1) state.currentPage = 1;

  const startIdx = (state.currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(startIdx, startIdx + PAGE_SIZE);
  const showingStart = filtered.length === 0 ? 0 : startIdx + 1;
  const showingEnd = Math.min(startIdx + PAGE_SIZE, filtered.length);

  if (els.tableCount) {
    els.tableCount.textContent = `Showing ${showingStart}-${showingEnd} of ${filtered.length} filtered (${windowRows.length} in window)`;
  }
  if (els.paginationInfo) {
    els.paginationInfo.textContent = `Page ${state.currentPage} of ${totalPages}`;
  }
  if (els.pagePrev) els.pagePrev.disabled = state.currentPage <= 1;
  if (els.pageNext) els.pageNext.disabled = state.currentPage >= totalPages;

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

export function openModal(row) {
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
      row.followUp === 1 ? `Yes (${row.followUpDate || "date missing"})` : "No",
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

export function closeModal() {
  els.modal?.classList.add("hidden");
}

export function refreshView() {
  const windowRows = filterByDays(state.allProfessors, state.selectedDays);
  updateKPIs(windowRows);
  renderTimelineChart(windowRows);
  renderRateChart(windowRows);
  renderTypesChart(windowRows);
  renderTable(windowRows);
}

export function loadPayload(payload, sourceLabel) {
  clearError();
  const rawRows = payload?.tables?.professors || payload?.professors || [];
  state.allProfessors = rawRows.map(normalizeRow);
  state.currentPage = 1;
  const exported = payload?.exported_at
    ? payload.exported_at.replace("T", " ")
    : "unknown";
  if (els.lastUpdated) {
    els.lastUpdated.textContent = `Source: ${sourceLabel} | Exported: ${exported} | Total in DB: ${state.allProfessors.length}`;
  }
  if (els.sidebarDbStatus) {
    els.sidebarDbStatus.textContent = `db.json: ${state.allProfessors.length} rows`;
  }
  refreshView();
}
