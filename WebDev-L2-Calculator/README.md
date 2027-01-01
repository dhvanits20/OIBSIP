# WebDev-L2-Calculator (CALC-02S Scientific)

Oasis Infobyte SIP — Web Development & Designing (Level 2, Task 1).

## Overview
A full scientific calculator built with **HTML5**, **CSS3 (CSS Grid)**, and **Vanilla JavaScript** using a custom recursive-descent expression parser (no `eval()`).

## Implemented Features
- **Arithmetic & Operator Chaining:** `+`, `−`, `×`, `÷`, `xʸ`, `%`, parentheses `( )`, and implicit multiplication
- **Scientific Functions:** `sin`, `cos`, `tan`, `sin⁻¹`, `cos⁻¹`, `tan⁻¹`, `ln`, `log`, `√x`, `x²`, `eˣ`, `1/x`, `n!`, `π`, `e`
- **Angle Mode & Memory:** `DEG` / `RAD` toggle, `MC`, `MR`, `M+`, `M−`, and `Ans` recall
- **Safety & Error Handling:** Division-by-zero, domain validation (`log(<=0)`, `sqrt(<0)`, `asin/acos` bounds), and syntax checks
- **UX:** Interactive **History Tape** (click any entry to reuse its result) and full keyboard support
