const expressionEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const keysContainer = document.querySelector(".keys");
const historyList = document.getElementById("history-list");
const clearHistoryBtn = document.getElementById("clear-history");

let tokens = [];
let currentInput = "0";
let justEvaluated = false;
let hasError = false;
let history = [];

const OP_SYMBOLS = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
};

function updateDisplay() {
  expressionEl.textContent = tokens
    .map((t) => (OP_SYMBOLS[t] ? ` ${OP_SYMBOLS[t]} ` : t))
    .join("");
  resultEl.textContent = currentInput;
}

function renderHistory() {
  historyList.innerHTML = "";
  if (history.length === 0) {
    const empty = document.createElement("li");
    empty.className = "history-empty";
    empty.textContent = "No calculations yet.";
    historyList.appendChild(empty);
    return;
  }

  history.slice(0, 8).forEach((entry) => {
    const li = document.createElement("li");
    li.className = "history-item";
    const expr = document.createElement("span");
    expr.textContent = entry.expr;
    const val = document.createElement("strong");
    val.textContent = `= ${entry.val}`;
    li.append(expr, val);
    historyList.appendChild(li);
  });
}

function resetCalculator() {
  tokens = [];
  currentInput = "0";
  justEvaluated = false;
  hasError = false;
  updateDisplay();
}

function appendDigit(digit) {
  if (hasError) resetCalculator();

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

function toggleSign() {
  if (hasError || currentInput === "0") return;
  currentInput = currentInput.startsWith("-")
    ? currentInput.slice(1)
    : `-${currentInput}`;
  updateDisplay();
}

function pushOperator(op) {
  if (hasError) resetCalculator();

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
  const pass1 = [];
  let i = 0;

  while (i < exprTokens.length) {
    const token = exprTokens[i];
    if (token === "*" || token === "/") {
      const prev = parseFloat(pass1.pop());
      const next = parseFloat(exprTokens[i + 1]);
      if (token === "/" && next === 0) {
        return { error: "Error: Div by 0" };
      }
      pass1.push(token === "*" ? prev * next : prev / next);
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

  const formattedExpr = fullExpr
    .map((t) => (OP_SYMBOLS[t] ? ` ${OP_SYMBOLS[t]} ` : t))
    .join("");
  expressionEl.textContent = `${formattedExpr} =`;
  resultEl.textContent = outcome.value;

  if (tokens.length > 0) {
    history.unshift({ expr: formattedExpr, val: outcome.value });
    renderHistory();
  }

  tokens = [];
  currentInput = outcome.value;
  justEvaluated = true;
}

function handleBackspace() {
  if (hasError || justEvaluated) {
    resetCalculator();
    return;
  }
  currentInput = currentInput.length <= 1 ? "0" : currentInput.slice(0, -1);
  if (currentInput === "-") currentInput = "0";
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
  } else if (button.dataset.action === "sign") {
    toggleSign();
  } else if (button.dataset.action === "equals") {
    calculateResult();
  }
});

document.addEventListener("keydown", (event) => {
  if (/^[0-9.]$/.test(event.key)) {
    appendDigit(event.key);
  } else if (["+", "-", "*", "/"].includes(event.key)) {
    pushOperator(event.key);
  } else if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    calculateResult();
  } else if (event.key === "Backspace") {
    handleBackspace();
  } else if (event.key === "Escape") {
    resetCalculator();
  }
});

clearHistoryBtn.addEventListener("click", () => {
  history = [];
  renderHistory();
});

updateDisplay();
renderHistory();
