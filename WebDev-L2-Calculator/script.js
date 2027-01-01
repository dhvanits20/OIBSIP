const expressionEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const keysContainer = document.querySelector(".keys");

let tokens = [];
let currentInput = "0";
let justEvaluated = false;
let hasError = false;

const OP_SYMBOLS = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
};

function updateDisplay() {
  const exprText = tokens
    .map((t) => (OP_SYMBOLS[t] ? ` ${OP_SYMBOLS[t]} ` : t))
    .join("");
  expressionEl.textContent = exprText;
  resultEl.textContent = currentInput;
}

function resetCalculator() {
  tokens = [];
  currentInput = "0";
  justEvaluated = false;
  hasError = false;
  updateDisplay();
}

function appendDigit(digit) {
  if (hasError) {
    resetCalculator();
  }

  if (justEvaluated) {
    tokens = [];
    currentInput = digit === "." ? "0." : digit;
    justEvaluated = false;
    updateDisplay();
    return;
  }

  if (digit === ".") {
    if (!currentInput.includes(".")) {
      currentInput += ".";
    }
  } else if (currentInput === "0") {
    currentInput = digit;
  } else {
    currentInput += digit;
  }

  updateDisplay();
}

function pushOperator(op) {
  if (hasError) {
    resetCalculator();
  }

  if (justEvaluated) {
    tokens = [currentInput, op];
    currentInput = "0";
    justEvaluated = false;
    updateDisplay();
    return;
  }

  if (tokens.length > 0 && OP_SYMBOLS[tokens[tokens.length - 1]] && currentInput === "0") {
    tokens[tokens.length - 1] = op;
  } else {
    tokens.push(currentInput, op);
    currentInput = "0";
  }

  updateDisplay();
}

function evaluateTokens(exprTokens) {
  // Precedence-aware evaluation without eval(): * and / first, then + and -
  const pass1 = [];
  let i = 0;

  while (i < exprTokens.length) {
    const token = exprTokens[i];
    if (token === "*" || token === "/") {
      const prev = parseFloat(pass1.pop());
      const next = parseFloat(exprTokens[i + 1]);
      if (token === "/" && next === 0) {
        return { error: "Cannot divide by 0" };
      }
      const val = token === "*" ? prev * next : prev / next;
      pass1.push(val);
      i += 2;
    } else {
      pass1.push(token);
      i += 1;
    }
  }

  let total = parseFloat(pass1[0]);
  for (let j = 1; j < pass1.length; j += 2) {
    const op = pass1[j];
    const next = parseFloat(pass1[j + 1]);
    if (op === "+") total += next;
    if (op === "-") total -= next;
  }

  const rounded = Math.round(total * 1e10) / 1e10;
  return { value: String(rounded) };
}

function calculateResult() {
  if (hasError) return;
  const fullExpr = [...tokens, currentInput];
  const outcome = evaluateTokens(fullExpr);

  if (outcome.error) {
    tokens = [];
    currentInput = outcome.error;
    hasError = true;
    justEvaluated = false;
    updateDisplay();
    return;
  }

  expressionEl.textContent =
    fullExpr.map((t) => (OP_SYMBOLS[t] ? ` ${OP_SYMBOLS[t]} ` : t)).join("") + " =";
  resultEl.textContent = outcome.value;
  tokens = [];
  currentInput = outcome.value;
  justEvaluated = true;
}

function handleBackspace() {
  if (hasError || justEvaluated) {
    resetCalculator();
    return;
  }
  if (currentInput.length <= 1) {
    currentInput = "0";
  } else {
    currentInput = currentInput.slice(0, -1);
  }
  updateDisplay();
}

keysContainer.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.digit !== undefined) {
    appendDigit(button.dataset.digit);
  } else if (button.dataset.op !== undefined) {
    pushOperator(button.dataset.op);
  } else if (button.dataset.action === "clear") {
    resetCalculator();
  } else if (button.dataset.action === "backspace") {
    handleBackspace();
  } else if (button.dataset.action === "equals") {
    calculateResult();
  }
});

updateDisplay();
