const form = document.getElementById("converter-form");
const tempInput = document.getElementById("temp-input");
const errorMsg = document.getElementById("error-msg");
const resC = document.getElementById("res-c");
const resF = document.getElementById("res-f");
const resK = document.getElementById("res-k");

const ABSOLUTE_ZERO = {
  C: -273.15,
  F: -459.67,
  K: 0,
};

function clearResults() {
  resC.textContent = "-- °C";
  resF.textContent = "-- °F";
  resK.textContent = "-- K";
}

function formatTemp(value) {
  return Number.isInteger(value) ? value.toString() : value.toFixed(2);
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

function validateAndConvert() {
  const raw = tempInput.value.trim();
  const selectedUnit = document.querySelector('input[name="unit"]:checked').value;

  if (!raw) {
    errorMsg.textContent = "Please enter a temperature value.";
    clearResults();
    return;
  }

  const numericValue = Number(raw);
  if (!Number.isFinite(numericValue)) {
    errorMsg.textContent = "Invalid input: please enter a valid number (e.g. 25 or -10.5).";
    clearResults();
    return;
  }

  if (numericValue < ABSOLUTE_ZERO[selectedUnit]) {
    const unitLabel = selectedUnit === "K" ? "K" : `°${selectedUnit}`;
    errorMsg.textContent = `Temperature cannot be below absolute zero (${ABSOLUTE_ZERO[selectedUnit]} ${unitLabel}).`;
    clearResults();
    return;
  }

  errorMsg.textContent = "";
  const converted = convertTemperature(numericValue, selectedUnit);
  resC.textContent = `${formatTemp(converted.C)} °C`;
  resF.textContent = `${formatTemp(converted.F)} °F`;
  resK.textContent = `${formatTemp(converted.K)} K`;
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
