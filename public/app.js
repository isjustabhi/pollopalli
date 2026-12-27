const form = document.getElementById("merit-form");
const percentageEl = document.getElementById("percentage");
const errorEl = document.getElementById("form-error");
const successEl = document.getElementById("form-success");

form.marksObtained.addEventListener("input", updatePercentage);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorEl.hidden = true;
  successEl.hidden = true;

  const agreed = form.agree.checked ? "yes" : "";
  const data = {
    category: "ssc",
    fullName: form.fullName.value,
    village: form.village.value,
    schoolName: form.schoolName.value,
    phone: form.phone.value,
    examYear: form.examYear.value,
    board: form.board.value,
    resultType: "year-only",
    marksObtained: form.marksObtained.value,
    maximumPossible: "600",
    reside: agreed,
    accuracy: agreed,
    consent: agreed,
  };

  try {
    const response = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Could not submit.");
    form.reset();
    percentageEl.textContent = "—";
    form.examYear.value = "2026";
    successEl.textContent = payload.message;
    successEl.hidden = false;
    successEl.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (error) {
    errorEl.textContent = error.message;
    errorEl.hidden = false;
  }
});

function updatePercentage() {
  const obtained = Number(form.marksObtained.value);
  if (!form.marksObtained.value) {
    percentageEl.textContent = "—";
    return;
  }
  percentageEl.textContent = `${((obtained / 600) * 100).toFixed(2)}%`;
}
