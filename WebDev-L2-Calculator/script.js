const expressionEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const keysContainer = document.querySelector(".keys");
const historyList = document.getElementById("history-list");
const clearHistoryBtn = document.getElementById("clear-history");
const angleToggleBtn = document.getElementById("angle-toggle");
const memIndicator = document.getElementById("mem-indicator");

let expr = "";
let lastAnswer = 0;
let memoryValue = 0;
let angleMode = "DEG"; // "DEG" | "RAD"
let justEvaluated = false;
let hasError = false;
let history = [];

const FUNCTIONS = new Set(["sin", "cos", "tan", "asin", "acos", "atan", "ln", "log", "sqrt", "exp", "inv"]);

function updateDisplay(resultOverride = null) {
  const pretty = expr
    .replaceAll("*", "×")
    .replaceAll("/", "÷")
    .replaceAll("pi", "π");
  expressionEl.textContent = pretty || "0";
  if (resultOverride !== null) {
    resultEl.textContent = resultOverride;
  } else if (!justEvaluated) {
    resultEl.textContent = pretty || "0";
  }
  memIndicator.classList.toggle("hidden", memoryValue === 0);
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
    const expSpan = document.createElement("span");
    expSpan.textContent = entry.expr;
    const valStrong = document.createElement("strong");
    valStrong.textContent = `= ${entry.val}`;
    li.append(expSpan, valStrong);
    li.addEventListener("click", () => {
      expr = String(entry.val);
      justEvaluated = true;
      hasError = false;
      updateDisplay(String(entry.val));
    });
    historyList.appendChild(li);
  });
}

function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error("Domain");
  }
  let res = 1;
  for (let i = 2; i <= n; i += 1) res *= i;
  return res;
}

function applyFunction(name, val) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const toDeg = (rad) => (rad * 180) / Math.PI;

  switch (name) {
    case "sin":
      return Math.sin(angleMode === "DEG" ? toRad(val) : val);
    case "cos":
      return Math.cos(angleMode === "DEG" ? toRad(val) : val);
    case "tan": {
      const rad = angleMode === "DEG" ? toRad(val) : val;
      if (Math.abs(Math.cos(rad)) < 1e-12) throw new Error("Domain");
      return Math.tan(rad);
    }
    case "asin":
      if (val < -1 || val > 1) throw new Error("Domain");
      return angleMode === "DEG" ? toDeg(Math.asin(val)) : Math.asin(val);
    case "acos":
      if (val < -1 || val > 1) throw new Error("Domain");
      return angleMode === "DEG" ? toDeg(Math.acos(val)) : Math.acos(val);
    case "atan":
      return angleMode === "DEG" ? toDeg(Math.atan(val)) : Math.atan(val);
    case "ln":
      if (val <= 0) throw new Error("Domain");
      return Math.log(val);
    case "log":
      if (val <= 0) throw new Error("Domain");
      return Math.log10(val);
    case "sqrt":
      if (val < 0) throw new Error("Domain");
      return Math.sqrt(val);
    case "exp":
      return Math.exp(val);
    case "inv":
      if (val === 0) throw new Error("Div by 0");
      return 1 / val;
    default:
      throw new Error("Syntax");
  }
}

function tokenize(input) {
  const tokens = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (ch === " ") {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let dots = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === ".") dots += 1;
        if (dots > 1) throw new Error("Syntax");
        numStr += input[i];
        i += 1;
      }
      tokens.push({ type: "num", value: parseFloat(numStr) });
      continue;
    }

    if (/[a-z]/i.test(ch)) {
      let ident = "";
      while (i < input.length && /[a-z]/i.test(input[i])) {
        ident += input[i];
        i += 1;
      }
      if (ident === "pi") {
        tokens.push({ type: "num", value: Math.PI });
      } else if (ident === "e") {
        tokens.push({ type: "num", value: Math.E });
      } else if (FUNCTIONS.has(ident)) {
        tokens.push({ type: "fn", value: ident });
      } else {
        throw new Error("Syntax");
      }
      continue;
    }

    if ("+-*/^()%!".includes(ch)) {
      tokens.push({ type: "sym", value: ch });
      i += 1;
      continue;
    }

    throw new Error("Syntax");
  }

  // Insert implicit multiplication (e.g. 2pi, 2(3), )(, 3sin(30))
  const expanded = [];
  for (let idx = 0; idx < tokens.length; idx += 1) {
    const curr = tokens[idx];
    const prev = expanded[expanded.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === "num" ||
        (prev.type === "sym" && (prev.value === ")" || prev.value === "!" || prev.value === "%"));
      const currStartsValue =
        curr.type === "num" || curr.type === "fn" || (curr.type === "sym" && curr.value === "(");
      if (prevEndsValue && currStartsValue) {
        expanded.push({ type: "sym", value: "*" });
      }
    }
    expanded.push(curr);
  }
  return expanded;
}

// Recursive descent parser without eval()
function evaluateExpression(rawExpr) {
  const tokens = tokenize(rawExpr);
  if (tokens.length === 0) return 0;
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseAddSub() {
    let left = parseMulDiv();
    while (peek() && peek().type === "sym" && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value;
      const right = parseMulDiv();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseMulDiv() {
    let left = parsePower();
    while (peek() && peek().type === "sym" && (peek().value === "*" || peek().value === "/")) {
      const op = consume().value;
      const right = parsePower();
      if (op === "/" && right === 0) throw new Error("Div by 0");
      left = op === "*" ? left * right : left / right;
    }
    return left;
  }

  function parsePower() {
    const base = parseUnary();
    if (peek() && peek().type === "sym" && peek().value === "^") {
      consume();
      const exponent = parsePower(); // right-associative
      return Math.pow(base, exponent);
    }
    return base;
  }

  function parseUnary() {
    if (peek() && peek().type === "sym" && (peek().value === "-" || peek().value === "+")) {
      const op = consume().value;
      const val = parseUnary();
      return op === "-" ? -val : val;
    }
    return parsePostfix();
  }

  function parsePostfix() {
    let val = parsePrimary();
    while (peek() && peek().type === "sym" && (peek().value === "!" || peek().value === "%")) {
      const op = consume().value;
      val = op === "!" ? factorial(val) : val / 100;
    }
    return val;
  }

  function parsePrimary() {
    const tok = peek();
    if (!tok) throw new Error("Syntax");

    if (tok.type === "num") {
      consume();
      return tok.value;
    }

    if (tok.type === "fn") {
      const fnName = consume().value;
      const arg = parsePrimary();
      return applyFunction(fnName, arg);
    }

    if (tok.type === "sym" && tok.value === "(") {
      consume();
      const inner = parseAddSub();
      if (!peek() || peek().type !== "sym" || peek().value !== ")") {
        throw new Error("Syntax");
      }
      consume();
      return inner;
    }

    throw new Error("Syntax");
  }

  const value = parseAddSub();
  if (pos < tokens.length) throw new Error("Syntax");
  if (!Number.isFinite(value)) throw new Error("Overflow");
  return Math.round(value * 1e10) / 1e10;
}

function resetAll() {
  expr = "";
  justEvaluated = false;
  hasError = false;
  updateDisplay("0");
}

function appendText(text, isOperator = false) {
  if (hasError) resetAll();
  if (justEvaluated) {
    expr = isOperator ? String(lastAnswer) : "";
    justEvaluated = false;
  }
  expr += text;
  updateDisplay();
}

function handleEquals() {
  if (!expr || hasError) return;
  try {
    const result = evaluateExpression(expr);
    const pretty = expr
      .replaceAll("*", "×")
      .replaceAll("/", "÷")
      .replaceAll("pi", "π");
    lastAnswer = result;
    history.unshift({ expr: pretty, val: String(result) });
    renderHistory();
    expressionEl.textContent = `${pretty} =`;
    resultEl.textContent = String(result);
    expr = String(result);
    justEvaluated = true;
  } catch (err) {
    hasError = true;
    justEvaluated = false;
    resultEl.textContent = `Error: ${err.message}`;
  }
}

function handleBackspace() {
  if (hasError || justEvaluated) {
    resetAll();
    return;
  }
  expr = expr.slice(0, -1);
  updateDisplay();
}

keysContainer.addEventListener("click", (event) => {
  const btn = event.target.closest("button");
  if (!btn) return;

  if (btn.dataset.digit !== undefined) {
    appendText(btn.dataset.digit);
  } else if (btn.dataset.op !== undefined) {
    appendText(btn.dataset.op, true);
  } else if (btn.dataset.fn !== undefined) {
    appendText(`${btn.dataset.fn}(`);
  } else if (btn.dataset.const !== undefined) {
    appendText(btn.dataset.const);
  } else if (btn.dataset.insert !== undefined) {
    appendText(btn.dataset.insert);
  } else if (btn.dataset.postfix !== undefined) {
    appendText(btn.dataset.postfix, true);
  } else if (btn.dataset.action === "clear") {
    resetAll();
  } else if (btn.dataset.action === "backspace") {
    handleBackspace();
  } else if (btn.dataset.action === "ans") {
    appendText(String(lastAnswer));
  } else if (btn.dataset.action === "equals") {
    handleEquals();
  } else if (btn.dataset.mem !== undefined) {
    const current = Number(resultEl.textContent);
    switch (btn.dataset.mem) {
      case "MC":
        memoryValue = 0;
        break;
      case "MR":
        appendText(String(memoryValue));
        break;
      case "M+":
        if (Number.isFinite(current)) memoryValue += current;
        break;
      case "M-":
        if (Number.isFinite(current)) memoryValue -= current;
        break;
      default:
        break;
    }
    memIndicator.classList.toggle("hidden", memoryValue === 0);
  }
});

angleToggleBtn.addEventListener("click", () => {
  angleMode = angleMode === "DEG" ? "RAD" : "DEG";
  angleToggleBtn.textContent = angleMode;
});

clearHistoryBtn.addEventListener("click", () => {
  history = [];
  renderHistory();
});

document.addEventListener("keydown", (event) => {
  if (/^[0-9.()]$/.test(event.key)) {
    appendText(event.key);
  } else if (["+", "-", "*", "/", "^", "%", "!"].includes(event.key)) {
    appendText(event.key, true);
  } else if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    handleEquals();
  } else if (event.key === "Backspace") {
    handleBackspace();
  } else if (event.key === "Escape") {
    resetAll();
  }
});

updateDisplay("0");
renderHistory();
