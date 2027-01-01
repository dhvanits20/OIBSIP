<div align="center">

# CALC-SCI — Scientific Calculator

**Oasis Infobyte SIP · Web Development & Designing (Level 2 · Task 1)**

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)]()
[![CSS Grid](https://img.shields.io/badge/Layout-CSS%20Grid-1572B6?style=flat-square)]()
[![No eval()](https://img.shields.io/badge/Parser-Shunting--Yard%20RPN-059669?style=flat-square)]()

</div>

---

## Overview

A Braun-inspired hardware scientific calculator built with **CSS Grid** and a custom **Shunting-Yard (RPN) expression parser**—zero `eval()` usage.

## Capabilities

- **Operator Chaining & Precedence:** Evaluates expressions like `5 + 3 × 2 = 11` and nested parentheses `( )`.
- **Scientific Functions:** `sin`, `cos`, `tan`, `ln`, `log₁₀`, `√x`, `x²`, `xʸ`, `n!`, `π`, `e`, and `+/-`.
- **`2nd` & Angle Modes:** Toggle `DEG`/`RAD` and secondary inverse functions (`sin⁻¹`, `cos⁻¹`, `tan⁻¹`, `eˣ`, `10ˣ`, `∛x`, `x³`, `1/x`).
- **Memory & History Tape:** `MC`, `MR`, `M+`, `M-` with active `M` badge, clickable History Tape, keyboard shortcuts, and division-by-zero error handling.

<details>
<summary><strong>Keyboard Shortcuts</strong></summary>

- `0-9`, `.`, `+`, `-`, `*`, `/`, `^`, `(`, `)` — Input tokens
- `Enter` or `=` — Evaluate expression
- `Backspace` — Delete last digit/token
- `Escape` — Clear (`C`)

</details>
