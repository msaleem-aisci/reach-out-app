import { els } from "./dom.js";

let toastTimer = null;

export function showToast(message, isError = false) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.toggle("error", isError);
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), 3500);
}

export function showConfirm({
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

export function showError(msg) {
  if (!els.errorBanner) return;
  els.errorBanner.textContent = msg;
  els.errorBanner.classList.remove("hidden");
}

export function clearError() {
  if (!els.errorBanner) return;
  els.errorBanner.classList.add("hidden");
  els.errorBanner.textContent = "";
}

export function parseDateStr(value) {
  if (!value) return null;
  const raw = String(value).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const d = new Date(`${raw}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDateISO(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text == null ? "" : String(text);
  return div.innerHTML;
}

export function stripHtml(text) {
  if (!text) return "";
  const div = document.createElement("div");
  div.innerHTML = String(text);
  return div.textContent || div.innerText || "";
}

export function parseResearchAreas(val) {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val.map((x) => String(x).trim()).filter(Boolean);
  }
  return String(val)
    .split(/[,|;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

export async function fetchWithRetry(
  url,
  options = {},
  maxRetries = 3,
  baseDelayMs = 1500,
) {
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
