(() => {
  // Change only this URL when deploying app.py to Render
  const API_BASE = "https://outeach.onrender.com/";

  let professors = [];

  const statusEl = document.getElementById("status");
  const errorEl = document.getElementById("error-banner");
  const searchInput = document.getElementById("search-input");
  const refreshBtn = document.getElementById("refresh-btn");
  const grid = document.getElementById("grid");

  const modal = document.getElementById("edit-modal");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalClose = document.getElementById("modal-close");
  const cancelBtn = document.getElementById("cancel-btn");
  const editForm = document.getElementById("edit-form");
  const editId = document.getElementById("edit-id");
  const editName = document.getElementById("edit-name");
  const editEmail = document.getElementById("edit-email");
  const editDepartment = document.getElementById("edit-department");
  const editAreas = document.getElementById("edit-areas");
  const saveBtn = document.getElementById("save-btn");

  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.classList.remove("hidden");
  }

  function clearError() {
    errorEl.textContent = "";
    errorEl.classList.add("hidden");
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  function parseAreas(val) {
    if (!val) return [];
    if (Array.isArray(val))
      return val.map((x) => String(x).trim()).filter(Boolean);
    return String(val)
      .split(/[,|;\n]+/)
      .map((x) => x.trim())
      .filter(Boolean);
  }

  function render() {
    const query = searchInput.value.trim().toLowerCase();
    const visible = professors.filter((p) => {
      if (!query) return true;
      const areas = parseAreas(p["research areas"]).join(" ");
      return [p.Name, p.Email, p.department, areas]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });

    statusEl.textContent = `${visible.length} of ${professors.length} professor(s)`;

    if (!visible.length) {
      grid.innerHTML = '<p class="subtitle">No professors found.</p>';
      return;
    }

    grid.innerHTML = visible
      .map((p) => {
        const id = String(p.id);
        const areas = parseAreas(p["research areas"]);
        const areasHtml = areas.length
          ? `<ul class="areas-list">${areas
              .map((a) => `<li>${escapeHtml(a)}</li>`)
              .join("")}</ul>`
          : '<p class="subtitle">-</p>';

        return `
          <div class="card">
            <h3>${escapeHtml(p.Name || "-")}</h3>
            <p class="email">${escapeHtml(p.Email || "-")}</p>
            ${p.department ? `<span class="dept">${escapeHtml(p.department)}</span>` : ""}
            <div class="areas-label">Research Areas</div>
            ${areasHtml}
            <div class="card-actions">
              <button type="button" class="btn primary edit-btn" data-id="${escapeHtml(id)}">Edit</button>
              <button type="button" class="btn danger delete-btn" data-id="${escapeHtml(id)}">Delete</button>
            </div>
          </div>`;
      })
      .join("");
  }

  async function loadProfessors() {
    clearError();
    try {
      const res = await fetch(`${API_BASE}/api/professors`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      professors = data.professors || [];
      render();
    } catch (err) {
      showError(`Could not load professors from ${API_BASE}: ${err.message}`);
      statusEl.textContent = "Disconnected";
    }
  }

  function openEditModal(prof) {
    editId.value = String(prof.id);
    editName.value = prof.Name || "";
    editEmail.value = prof.Email || "";
    editDepartment.value = prof.department || "";
    editAreas.value = parseAreas(prof["research areas"]).join(", ");
    modal.classList.remove("hidden");
  }

  function closeEditModal() {
    modal.classList.add("hidden");
  }

  // Events
  searchInput.addEventListener("input", render);
  refreshBtn.addEventListener("click", loadProfessors);

  grid.addEventListener("click", async (e) => {
    const editBtn = e.target.closest(".edit-btn");
    if (editBtn) {
      const prof = professors.find((p) => String(p.id) === editBtn.dataset.id);
      if (prof) openEditModal(prof);
      return;
    }

    const delBtn = e.target.closest(".delete-btn");
    if (delBtn) {
      const id = delBtn.dataset.id;
      const prof = professors.find((p) => String(p.id) === id);
      if (!prof) return;
      if (!confirm(`Delete "${prof.Name}" from professors.json?`)) return;

      clearError();
      try {
        const res = await fetch(
          `${API_BASE}/api/professors/${encodeURIComponent(id)}`,
          { method: "DELETE" },
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        professors = professors.filter((p) => String(p.id) !== id);
        render();
      } catch (err) {
        showError(`Delete failed: ${err.message}`);
      }
    }
  });

  editForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = editId.value;
    const payload = {
      Name: editName.value.trim(),
      Email: editEmail.value.trim(),
      department: editDepartment.value.trim(),
      research_areas: parseAreas(editAreas.value),
    };

    clearError();
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";
    try {
      const res = await fetch(
        `${API_BASE}/api/professors/${encodeURIComponent(id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      professors = professors.map((p) =>
        String(p.id) === id ? data.professor : p,
      );
      closeEditModal();
      render();
    } catch (err) {
      showError(`Save failed: ${err.message}`);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Save Changes";
    }
  });

  modalClose.addEventListener("click", closeEditModal);
  cancelBtn.addEventListener("click", closeEditModal);
  modalBackdrop.addEventListener("click", closeEditModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeEditModal();
  });

  loadProfessors();
})();
