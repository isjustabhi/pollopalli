const loginPanel = document.getElementById("login-panel");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const rowsEl = document.getElementById("app-rows");
const emptyEl = document.getElementById("dash-empty");
const categoryFilter = document.getElementById("filter-category");
const statusFilter = document.getElementById("filter-status");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginError.hidden = true;
  const response = await fetch("/api/organizer/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: loginForm.password.value }),
  });
  const payload = await response.json();
  if (!response.ok) {
    loginError.textContent = payload.error || "Could not log in.";
    loginError.hidden = false;
    return;
  }
  showDashboard();
});

document.getElementById("logout-btn").addEventListener("click", async () => {
  await fetch("/api/organizer/logout", { method: "POST" });
  dashboard.hidden = true;
  loginPanel.hidden = false;
});

categoryFilter.addEventListener("change", loadApplications);
statusFilter.addEventListener("change", loadApplications);

checkSession();

async function checkSession() {
  const response = await fetch("/api/organizer/session");
  const payload = await response.json();
  if (payload.authenticated) showDashboard();
}

function showDashboard() {
  loginPanel.hidden = true;
  dashboard.hidden = false;
  loadApplications();
}

async function loadApplications() {
  const params = new URLSearchParams();
  if (categoryFilter.value) params.set("category", categoryFilter.value);
  if (statusFilter.value) params.set("status", statusFilter.value);
  const response = await fetch(`/api/organizer/applications?${params}`);
  if (response.status === 401) {
    dashboard.hidden = true;
    loginPanel.hidden = false;
    return;
  }
  const payload = await response.json();
  const applications = payload.applications || [];
  emptyEl.hidden = applications.length > 0;
  rowsEl.innerHTML = applications.map(rowHtml).join("");
  rowsEl.querySelectorAll("[data-status]").forEach((button) => {
    button.addEventListener("click", () => updateStatus(button.dataset.id, button.dataset.status));
  });
}

function rowHtml(item) {
  return `<tr>
    <td>
      <strong>${escapeHtml(item.fullName)}</strong>
      <small>${escapeHtml(item.village)} · ${escapeHtml(item.schoolName)}</small>
    </td>
    <td>
      ${escapeHtml(item.categoryLabel)} · ${escapeHtml(item.examYear)}
      <small>${escapeHtml(item.board)} · ${item.resultType === "combined" ? "Combined" : "Year-only"}</small>
    </td>
    <td>${item.marksObtained} / ${item.maximumPossible}</td>
    <td>${item.percentage.toFixed(2)}</td>
    <td><span class="status ${item.status}">${item.status}</span></td>
    <td class="row-actions">
      <a href="/api/organizer/applications/${item.id}/memo" target="_blank" rel="noreferrer">Memo</a>
      <button type="button" data-id="${item.id}" data-status="approved">Approve</button>
      <button type="button" data-id="${item.id}" data-status="rejected">Reject</button>
    </td>
  </tr>`;
}

async function updateStatus(id, status) {
  await fetch(`/api/organizer/applications/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  loadApplications();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
