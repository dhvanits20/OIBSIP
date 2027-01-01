const expressionEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const keysContainer = document.querySelector(".keys");
const historyList = document.getElementById("history-list");
const clearHistoryBtn = document.getElementById("clear-history");
const angleToggle = document.getElementById("angle-toggle");
const secondToggle = document.getElementById("second-toggle");
const memIndicator = document.getElementById("mem-indicator");

let tokens = [];
let currentInput = "";
let justEvaluated = false;
let hasError = false;
let angleMode = "DEG";
let secondMode = false;
let memory = 0;
let history = [];

const OP_SYMBOLS = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
  "^": "^",
};

const PRECEDENCE = {
  "+": 1,
  "-": 1,
  "*": 2,
  "/": 2,
  "^": 3,
};

const FN_LABELS = {
  sin: ["sin", "sin⁻¹"],
  cos: ["cos", "cos⁻¹"],
  tan: ["tan", "tan⁻¹"],
  ln: ["ln", "eˣ"],
  log: ["log", "10ˣ"],
  sqrt: ["√x", "∛x"],
  sq: ["x²", "x³"],
  fact: ["n!", "1/x"],
};

function updateDisplay() {
  const exprStr = tokens
    .map((t) => (OP_SYMBOLS[t] ? ` ${OP_SYMBOLS[t]} ` : t))
    .join("");
  expressionEl.textContent = exprStr;
  resultEl.textContent = currentInput || "0";
}

function updateMemoryBadge() {
  memIndicator.classList.toggle("hidden", memory === 0);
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

  history.slice(0, 12).forEach((entry) => {
    const li = document.createElement("li");
    li.className = "history-item";
    li.title = "Click to load result";
    const expr = document.createElement("span");
    expr.textContent = entry.expr;
    const val = document.createElement("strong");
    val.textContent = `= ${entry.val}`;
    li.append(expr, val);
    li.addEventListener("click", () => {
      tokens = [];
      currentInput = entry.val;
      justEvaluated = false;
      hasError = false;
      updateDisplay();
    });
    historyList.appendChild(li);
  });
}

function resetCalculator() {
  tokens = [];
  currentInput = "";
  justEvaluated = false;
  hasError = false;
  updateDisplay();
}

function formatNumber(n) {
  if (!Number.isFinite(n)) return "Math Error";
  const rounded = Math.round(n * 1e10) / 1e10;
  return String(rounded);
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
    if (!currentInput) currentInput = "0.";
    else if (!currentInput.includes(".")) currentInput += ".";
  } else if (currentInput === "0") {
    currentInput = digit;
  } else {
    currentInput += digit;
  }
  updateDisplay();
}

function insertConstant(name) {
  if (hasError) resetCalculator();
  if (justEvaluated) {
    tokens = [];
    justEvaluated = false;
  }
  const value = name === "pi" ? Math.PI : Math.E;
  currentInput = formatNumber(value);
  updateDisplay();
}

function pushParen(paren) {
  if (hasError) resetCalculator();
  if (justEvaluated) {
    tokens = [];
    justEvaluated = false;
  }

  if (paren === "(") {
    if (currentInput) {
      tokens.push(currentInput, "*");
      currentInput = "";
    }
    tokens.push("(");
  } else {
    if (currentInput) {
      tokens.push(currentInput);
      currentInput = "";
    }
    tokens.push(")");
  }
  updateDisplay();
}

function pushOperator(op) {
  if (hasError) resetCalculator();
  if (justEvaluated) {
    tokens = [currentInput || "0", op];
    currentInput = "";
    justEvaluated = false;
    updateDisplay();
    return;
  }

  if (currentInput) {
    tokens.push(currentInput, op);
    currentInput = "";
  } else if (tokens.length > 0 && OP_SYMBOLS[tokens[tokens.length - 1]]) {
    tokens[tokens.length - 1] = op;
  } else if (tokens.length > 0 && tokens[tokens.length - 1] === ")") {
    tokens.push(op);
  } else {
    tokens.push("0", op);
  }
  updateDisplay();
}

function toggleSign() {
  if (hasError) return;
  if (!currentInput || currentInput === "0") return;
  currentInput = currentInput.startsWith("-")
    ? currentInput.slice(1)
    : `-${currentInput}`;
  updateDisplay();
}

function factorial(n) {
  if (n < 0 || !Number.isInteger(n) || n > 170) return NaN;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function applyUnaryFunction(fnName) {
  if (hasError) resetCalculator();
  const val = parseFloat(currentInput || "0");
  const toRad = (deg) => (deg * Math.PI) / 180;
  const fromRad = (rad) => (rad * 180) / Math.PI;
  let res;

  switch (fnName) {
    case "sin":
      res = angleMode === "DEG" ? Math.sin(toRad(val)) : Math.sin(val);
      break;
    case "asin":
      res = angleMode === "DEG" ? fromRad(Math.asin(val)) : Math.asin(val);
      break;
    case "cos":
      res = angleMode === "DEG" ? Math.cos(toRad(val)) : Math.cos(val);
      break;
    case "acos":
      res = angleMode === "DEG" ? fromRad(Math.acos(val)) : Math.acos(val);
      break;
    case "tan":
      res = angleMode === "DEG" ? Math.tan(toRad(val)) : Math.tan(val);
      break;
    case "atan":
      res = angleMode === "DEG" ? fromRad(Math.atan(val)) : Math.atan(val);
      break;
    case "ln":
      res = Math.log(val);
      break;
    case "exp":
      res = Math.exp(val);
      break;
    case "log":
      res = Math.log10(val);
      break;
    case "pow10":
      res = Math.pow(10, val);
      break;
    case "sqrt":
      res = Math.sqrt(val);
      break;
    case "cbrt":
      res = Math.cbrt(val);
      break;
    case "sq":
      res = val * val;
      break;
    case "cube":
      res = val * val * val;
      break;
    case "fact":
      res = factorial(val);
      break;
    case "inv":
      if (val === 0) {
        currentInput = "Error: Div by 0";
        hasError = true;
        updateDisplay();
        return;
      }
      res = 1 / val;
      break;
    default:
      return;
  }

  const formatted = formatNumber(res);
  if (formatted === "Math Error") {
    currentInput = "Math Error";
    hasError = true;
  } else {
    currentInput = formatted;
  }
  justEvaluated = false;
  updateDisplay();
}

function evaluateExpression(exprTokens) {
  // Shunting-yard to RPN without eval()
  const output = [];
  const ops = [];

  for (const token of exprTokens) {
    if (!Number.isNaN(Number(token))) {
      output.push(parseFloat(token));
    } else if (token === "(") {
      ops.push(token);
    } else if (token === ")") {
      while (ops.length && ops[ops.length - 1] !== "(") {
        output.push(ops.pop());
      }
      if (!ops.length) return { error: "Syntax Error" };
      ops.pop();
    } else if (PRECEDENCE[token]) {
      while (
        ops.length &&
        PRECEDENCE[ops[ops.length - 1]] &&
        ((token !== "^" && PRECEDENCE[ops[ops.length - 1]] >= PRECEDENCE[token]) ||
          (token === "^" && PRECEDENCE[ops[ops.length - 1]] > PRECEDENCE[token]))
      ) {
        output.push(ops.pop());
      }
      ops.push(token);
    }
  }

  while (ops.length) {
    const top = ops.pop();
    if (top === "(") return { error: "Syntax Error" };
    output.push(top);
  }

  const stack = [];
  for (const item of output) {
    if (typeof item === "number") {
      stack.push(item);
    } else {
      const b = stack.pop();
      const a = stack.pop();
      if (a === undefined || b === undefined) return { error: "Syntax Error" };
      if (item === "/" && b === 0) return { error: "Error: Div by 0" };
      if (item === "+") stack.push(a + b);
      else if (item === "-") stack.push(a - b);
      else if (item === "*") stack.push(a * b);
      else if (item === "/") stack.push(a / b);
      else if (item === "^") stack.push(Math.pow(a, b));
    }
  }

  if (stack.length !== 1) return { error: "Syntax Error" };
  const formatted = formatNumber(stack[0]);
  return formatted === "Math Error" ? { error: "Math Error" } : { value: formatted };
}

function calculateResult() {
  if (hasError) return;
  const fullExpr = [...tokens];
  if (currentInput) fullExpr.push(currentInput);
  if (fullExpr.length === 0) return;

  const outcome = evaluateExpression(fullExpr);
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

  history.unshift({ expr: formattedExpr, val: outcome.value });
  renderHistory();

  tokens = [];
  currentInput = outcome.value;
  justEvaluated = true;
}

function handleBackspace() {
  if (hasError || justEvaluated) {
    resetCalculator();
    return;
  }
  if (currentInput) {
    currentInput = currentInput.slice(0, -1);
    if (currentInput === "-") currentInput = "";
  } else if (tokens.length > 0) {
    tokens.pop();
  }
  updateDisplay();
}

function handleMemory(action) {
  const current = parseFloat(currentInput || "0") || 0;
  if (action === "MC") memory = 0;
  else if (action === "MR") {
    currentInput = formatNumber(memory);
    justEvaluated = false;
    updateDisplay();
  } else if (action === "M+") memory += current;
  else if (action === "M-") memory -= current;
  updateMemoryBadge();
}

angleToggle.addEventListener("click", () => {
  angleMode = angleMode === "DEG" ? "RAD" : "DEG";
  angleToggle.textContent = angleMode;
  angleToggle.classList.toggle("active", angleMode === "RAD");
});

secondToggle.addEventListener("click", () => {
  secondMode = !secondMode;
  secondToggle.classList.toggle("active", secondMode);
  document.querySelectorAll("[data-fn]").forEach((btn) => {
    const labels = FN_LABELS[btn.dataset.fn];
    if (labels) btn.textContent = secondMode ? labels[1] : labels[0];
  });
});

keysContainer.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.digit !== undefined) appendDigit(button.dataset.digit);
  else if (button.dataset.op !== undefined) pushOperator(button.dataset.op);
  else if (button.dataset.paren !== undefined) pushParen(button.dataset.paren);
  else if (button.dataset.const !== undefined) insertConstant(button.dataset.const);
  else if (button.dataset.mem !== undefined) handleMemory(button.dataset.mem);
  else if (button.dataset.fn !== undefined) {
    const fn = secondMode && button.dataset.fn2 ? button.dataset.fn2 : button.dataset.fn;
    applyUnaryFunction(fn);
  } else if (button.dataset.action === "clear") resetCalculator();
  else if (button.dataset.action === "backspace") handleBackspace();
  else if (button.dataset.action === "sign") toggleSign();
  else if (button.dataset.action === "equals") calculateResult();
});

document.addEventListener("keydown", (event) => {
  if (/^[0-9.]$/.test(event.key)) appendDigit(event.key);
  else if (["+", "-", "*", "/", "^"].includes(event.key)) pushOperator(event.key);
  else if (event.key === "(" || event.key === ")") pushParen(event.key);
  else if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    calculateResult();
  } else if (event.key === "Backspace") handleBackspace();
  else if (event.key === "Escape") resetCalculator();
});

clearHistoryBtn.addEventListener("click", () => {
  history = [];
  renderHistory();
});

updateDisplay();
renderHistory();
updateMemoryBadge();
