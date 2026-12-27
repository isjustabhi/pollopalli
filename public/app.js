const BOARDS = {
  ssc: ["AP SSC / DGE", "Telangana SSC / DGE"],
  inter1: ["AP Intermediate", "Telangana Intermediate"],
  inter2: ["AP Intermediate", "Telangana Intermediate"],
};

const form = document.getElementById("merit-form");
const boardSelect = form.board;
const percentageEl = document.getElementById("percentage");
const fileNameEl = document.getElementById("file-name");
const errorEl = document.getElementById("form-error");
const successEl = document.getElementById("form-success");
const memoInput = document.getElementById("memo");

form.querySelectorAll('input[name="category"]').forEach((input) => {
  input.addEventListener("change", () => {
    const boards = BOARDS[input.value] || [];
    boardSelect.innerHTML = boards.map((board) => `<option value="${board}">${board}</option>`).join("");
    form.maximumPossible.value = input.value === "ssc" ? "600" : "470";
    updatePercentage();
  });
});

["marksObtained", "maximumPossible"].forEach((name) => {
  form[name].addEventListener("input", updatePercentage);
});

memoInput.addEventListener("change", () => {
  const file = memoInput.files[0];
  fileNameEl.textContent = file ? file.name : "No file chosen";
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorEl.hidden = true;
  successEl.hidden = true;

  const file = memoInput.files[0];
  if (file && file.size > 5 * 1024 * 1024) {
    showError("Marks memo must be 5 MB or smaller.");
    return;
  }

  const data = new FormData(form);
  if (!form.reside.checked) data.delete("reside");
  if (!form.accuracy.checked) data.delete("accuracy");
  if (!form.consent.checked) data.delete("consent");

  try {
    const response = await fetch("/api/applications", { method: "POST", body: data });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Could not submit the application.");
    form.reset();
    boardSelect.innerHTML = '<option value="">Select exam category first</option>';
    fileNameEl.textContent = "No file chosen";
    percentageEl.textContent = "—";
    form.examYear.value = "2026";
    form.maximumPossible.value = "600";
    successEl.textContent = payload.message;
    successEl.hidden = false;
    successEl.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (error) {
    showError(error.message);
  }
});

function updatePercentage() {
  const obtained = Number(form.marksObtained.value);
  const maximum = Number(form.maximumPossible.value);
  if (!form.marksObtained.value || !maximum) {
    percentageEl.textContent = "—";
    return;
  }
  percentageEl.textContent = `${((obtained / maximum) * 100).toFixed(2)}%`;
}

function showError(message) {
  errorEl.textContent = message;
  errorEl.hidden = false;
}
