const BOARDS = ["AP SSC / DGE", "Telangana SSC / DGE"];

const form = document.getElementById("merit-form");
const boardSelect = form.board;
const percentageEl = document.getElementById("percentage");
const errorEl = document.getElementById("form-error");
const successEl = document.getElementById("form-success");

boardSelect.innerHTML = BOARDS.map((board) => `<option value="${board}">${board}</option>`).join("");

["marksObtained", "maximumPossible"].forEach((name) => {
  form[name].addEventListener("input", updatePercentage);
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorEl.hidden = true;
  successEl.hidden = true;

  const data = {
    category: "ssc",
    fullName: form.fullName.value,
    village: form.village.value,
    schoolName: form.schoolName.value,
    phone: form.phone.value,
    examYear: form.examYear.value,
    board: form.board.value,
    resultType: form.resultType.value,
    marksObtained: form.marksObtained.value,
    maximumPossible: form.maximumPossible.value,
    reside: form.reside.checked ? "yes" : "",
    accuracy: form.accuracy.checked ? "yes" : "",
    consent: form.consent.checked ? "yes" : "",
  };

  try {
    const response = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Could not submit the application.");
    form.reset();
    form.category.checked = true;
    boardSelect.innerHTML = BOARDS.map((board) => `<option value="${board}">${board}</option>`).join("");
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
