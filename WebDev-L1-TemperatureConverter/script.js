const form = document.getElementById("converter-form");
const tempInput = document.getElementById("temp-input");
const unitSelect = document.getElementById("unit-select");
const errorMsg = document.getElementById("error-msg");
const resC = document.getElementById("res-c");
const resF = document.getElementById("res-f");
const resK = document.getElementById("res-k");
const meterFill = document.getElementById("meter-fill");
const thermalTag = document.getElementById("thermal-tag");
const formulaNote = document.getElementById("formula-note");

const ABSOLUTE_ZERO = {
  C: -273.15,
  F: -459.67,
  K: 0,
};

function clearResults() {
  resC.textContent = "-- °C";
  resF.textContent = "-- °F";
  resK.textContent = "-- K";
  meterFill.style.width = "0%";
  thermalTag.textContent = "Awaiting input";
}

function formatTemp(value) {
  return Number.isInteger(value) ? value.toString() : Number(value.toFixed(2)).toString();
}

function convertTemperature(value, unit) {
  let celsius;
  if (unit === "C") {
    celsius = value;
  } else if (unit === "F") {
    celsius = ((value - 32) * 5) / 9;
  } else {
    celsius = value - 273.15;
  }

  return {
    C: celsius,
    F: (celsius * 9) / 5 + 32,
    K: celsius + 273.15,
  };
}

function updateThermalMeter(celsius) {
  const clamped = Math.max(-273.15, Math.min(100, celsius));
  const pct = ((clamped + 273.15) / 373.15) * 100;
  meterFill.style.width = `${pct.toFixed(1)}%`;

  if (celsius <= 0) {
    thermalTag.textContent = "Freezing / Cryogenic";
  } else if (celsius < 30) {
    thermalTag.textContent = "Ambient / Cool";
  } else if (celsius < 100) {
    thermalTag.textContent = "Warm / Hot";
  } else {
    thermalTag.textContent = "Boiling+";
  }
}

function validateAndConvert() {
  const raw = tempInput.value.trim();
  const selectedUnit = unitSelect.value;

  if (!raw) {
    errorMsg.textContent = "Please enter a temperature value.";
    clearResults();
    return;
  }

  const numericValue = Number(raw);
  if (!Number.isFinite(numericValue)) {
    errorMsg.textContent = "Invalid input: enter a numeric value (e.g. 25 or -40).";
    clearResults();
    return;
  }

  if (numericValue < ABSOLUTE_ZERO[selectedUnit]) {
    const unitLabel = selectedUnit === "K" ? "K" : `°${selectedUnit}`;
    errorMsg.textContent = `Value cannot be below absolute zero (${ABSOLUTE_ZERO[selectedUnit]} ${unitLabel}).`;
    clearResults();
    return;
  }

  errorMsg.textContent = "";
  const converted = convertTemperature(numericValue, selectedUnit);
  resC.textContent = `${formatTemp(converted.C)} °C`;
  resF.textContent = `${formatTemp(converted.F)} °F`;
  resK.textContent = `${formatTemp(converted.K)} K`;
  updateThermalMeter(converted.C);

  formulaNote.textContent = `Base: ${formatTemp(converted.C)} °C · (${formatTemp(converted.C)} × 9/5) + 32 = ${formatTemp(converted.F)} °F`;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  validateAndConvert();
});

tempInput.addEventListener("input", () => {
  if (tempInput.value.trim() === "") {
    errorMsg.textContent = "";
    clearResults();
  }
});

document.querySelectorAll(".preset-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    tempInput.value = chip.dataset.val;
    unitSelect.value = chip.dataset.unit;
    validateAndConvert();
  });
});

document.querySelectorAll(".copy-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const target = document.getElementById(btn.dataset.copy);
    if (!target || target.textContent.startsWith("--")) return;
    try {
      await navigator.clipboard.writeText(target.textContent);
      const prev = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(() => {
        btn.textContent = prev;
      }, 1000);
    } catch {
      // Clipboard API unavailable in non-HTTPS context
    }
  });
});
