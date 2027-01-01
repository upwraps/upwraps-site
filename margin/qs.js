/* Margin: questions that write themselves, with a worked mark scheme for each.
   Every generator returns { q (HTML), text (plain), ans: [numbers], any (order doesn't matter), tol, form, steps: [HTML], marks }. */
(() => {
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const nz = (a, b) => { let v = 0; while (!v) v = ri(a, b); return v; };
  const pick = (L) => L[Math.floor(Math.random() * L.length)];
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const frac = (n, d) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; n /= g; d /= g; return d === 1 ? `${n}` : `<span class="fr"><i>${n}</i><i>${d}</i></span>`; };
  const fracT = (n, d) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; n /= g; d /= g; return d === 1 ? `${n}` : `${n}/${d}`; };
  const sgn = (v, first) => (v < 0 ? (first ? "−" : " − ") : first ? "" : " + ");
  // a polynomial from [coefficient, power] pairs, in HTML and plain text
  const poly = (terms, v = "x") => {
    let h = "", t = "";
    terms.filter(([c]) => c).forEach(([c, p], i) => {
      const a = Math.abs(c), co = a === 1 && p ? "" : a;
      h += sgn(c, !i) + co + (p ? `<em>${v}</em>` : "") + (p > 1 ? `<sup>${p}</sup>` : "");
      t += (c < 0 ? (i ? " - " : "-") : i ? " + " : "") + co + (p ? v : "") + (p > 1 ? `^${p}` : "");
    });
    return [h || "0", t || "0"];
  };
  const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;
  const sf3 = (x) => Number(x.toPrecision(3));

  const T = {
    linear: { name: "Linear equations", level: "GCSE", make() {
      const x = nz(-9, 9), a = ri(2, 9), c = ri(1, 9) === a ? a + 1 : ri(1, 9), b = ri(-12, 12), d = (a - c) * x + b;
      const [L] = poly([[a, 1], [b, 0]]), [R] = poly([[c, 1], [d, 0]]);
      return { q: `Solve ${L} = ${R}`, text: `Solve ${poly([[a, 1], [b, 0]])[1]} = ${poly([[c, 1], [d, 0]])[1]}`, ans: [x], tol: 1e-6, form: "x = …", marks: 2,
        steps: [`Get the <em>x</em> terms on one side: ${poly([[a - c, 1]])[0]} = ${d - b}`, `Divide by ${a - c}: <em>x</em> = ${x}`] };
    } },
    quadratic: { name: "Solving quadratics", level: "GCSE", make() {
      const p = nz(-9, 9), q = nz(-9, 9), b = -(p + q), c = p * q, [h, t] = poly([[1, 2], [b, 1], [c, 0]]);
      return { q: `Solve ${h} = 0`, text: `Solve ${t} = 0`, ans: [p, q], any: true, tol: 1e-6, form: "both values, e.g. 2, −5", marks: 3,
        steps: [`Find two numbers that multiply to ${c} and add to ${b}: ${-p} and ${-q}`, `Factorise: (<em>x</em>${sgn(-p)}${Math.abs(p)})(<em>x</em>${sgn(-q)}${Math.abs(q)}) = 0`, `So <em>x</em> = ${p} or <em>x</em> = ${q}`] };
    } },
    simultaneous: { name: "Simultaneous equations", level: "GCSE", make() {
      const x = nz(-6, 6), y = nz(-6, 6); let a1, b1, a2, b2; do { a1 = nz(-5, 5); b1 = nz(-5, 5); a2 = nz(-5, 5); b2 = nz(-5, 5); } while (a1 * b2 - a2 * b1 === 0);
      const c1 = a1 * x + b1 * y, c2 = a2 * x + b2 * y, e = (a, b, c) => `${poly([[a, 1]])[0]}${sgn(b)}${Math.abs(b) === 1 ? "" : Math.abs(b)}<em>y</em> = ${c}`;
      const et = (a, b, c) => `${poly([[a, 1]])[1]} ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}y = ${c}`;
      return { q: `Solve at the same time:<br>${e(a1, b1, c1)}<br>${e(a2, b2, c2)}`, text: `Solve simultaneously: ${et(a1, b1, c1)} and ${et(a2, b2, c2)}`, ans: [x, y], tol: 1e-6, form: "x, y", marks: 4,
        steps: [`Multiply the first by ${Math.abs(a2)} and the second by ${Math.abs(a1)} so the <em>x</em> terms match`, `Subtract to get ${a1 * b2 - a2 * b1}<em>y</em> = ${a1 * c2 - a2 * c1}, so <em>y</em> = ${y}`, `Put <em>y</em> back into the first: <em>x</em> = ${x}`] };
    } },
    pythagoras: { name: "Pythagoras", level: "GCSE", make() {
      const a = ri(3, 15), b = ri(4, 18), c = Math.hypot(a, b);
      return { q: `A right-angled triangle has shorter sides ${a} cm and ${b} cm. Find the longest side, to 1 decimal place.`, text: `Right-angled triangle, shorter sides ${a} cm and ${b} cm. Find the hypotenuse to 1 dp.`, ans: [r1(c)], tol: 0.051, form: "a length in cm", marks: 3,
        steps: [`<em>c</em><sup>2</sup> = ${a}<sup>2</sup> + ${b}<sup>2</sup> = ${a * a + b * b}`, `<em>c</em> = √${a * a + b * b} = ${c.toFixed(4)}…`, `${r1(c)} cm to 1 dp`] };
    } },
    trig: { name: "Right-angle trigonometry", level: "GCSE", make() {
      const h = ri(5, 30), ang = ri(15, 75), k = pick(["opposite", "adjacent"]), v = k === "opposite" ? h * Math.sin(ang * Math.PI / 180) : h * Math.cos(ang * Math.PI / 180);
      return { q: `The hypotenuse of a right-angled triangle is ${h} cm and one angle is ${ang}°. Find the side ${k} that angle, to 1 decimal place.`, text: `Hypotenuse ${h} cm, angle ${ang} degrees. Find the ${k} side to 1 dp.`, ans: [r1(v)], tol: 0.051, form: "a length in cm", marks: 3,
        steps: [`${k === "opposite" ? "sin" : "cos"} ${ang}° = ${k} ÷ ${h}`, `${k} = ${h} × ${k === "opposite" ? "sin" : "cos"} ${ang}° = ${v.toFixed(4)}…`, `${r1(v)} cm`] };
    } },
    compound: { name: "Compound interest", level: "GCSE", make() {
      const P = ri(5, 60) * 100, r = pick([1.5, 2, 2.5, 3, 3.5, 4, 5, 6]), n = ri(2, 8), v = P * (1 + r / 100) ** n;
      return { q: `£${P.toLocaleString("en-GB")} is saved at ${r}% compound interest a year. How much is there after ${n} years, to the nearest penny?`, text: `£${P} at ${r}% compound interest for ${n} years. Amount to nearest penny?`, ans: [r2(v)], tol: 0.006, form: "an amount in £", marks: 3,
        steps: [`The multiplier is 1 + ${r}/100 = ${1 + r / 100}`, `${P} × ${1 + r / 100}<sup>${n}</sup> = ${v.toFixed(4)}…`, `£${r2(v).toFixed(2)}`] };
    } },
    probability: { name: "Probability", level: "GCSE", make() {
      const r = ri(3, 8), g = ri(2, 8), t = r + g, n = r * (r - 1), d = t * (t - 1);
      return { q: `A bag has ${r} red and ${g} green counters. Two are taken out without putting the first back. Find the probability both are red.`, text: `Bag: ${r} red, ${g} green. Two taken without replacement. P(both red)?`, ans: [n / d], tol: 1e-4, form: "a fraction like 3/14, or a decimal", marks: 3,
        steps: [`First red: ${r}/${t}`, `Second red, with one red gone: ${r - 1}/${t - 1}`, `Multiply: ${r}/${t} × ${r - 1}/${t - 1} = ${frac(n, d)}`] };
    } },
    surds: { name: "Surds", level: "GCSE", make() {
      const a = ri(2, 9), b = pick([2, 3, 5, 6, 7, 10, 11]), n = a * a * b;
      return { q: `Write √${n} in the form <em>a</em>√<em>b</em>, where <em>b</em> is as small as possible.`, text: `Write sqrt(${n}) as a sqrt(b), b as small as possible.`, ans: [a, b], tol: 1e-6, form: "a, b", marks: 2,
        steps: [`Find the biggest square factor: ${n} = ${a * a} × ${b}`, `√${n} = √${a * a} × √${b} = ${a}√${b}`] };
    } },
    differentiate: { name: "Differentiation", level: "A-level", make() {
      const a = nz(-4, 4), b = nz(-6, 6), c = ri(-9, 9), d = ri(-9, 9), k = nz(-3, 3), [h, t] = poly([[a, 3], [b, 2], [c, 1], [d, 0]]), v = 3 * a * k * k + 2 * b * k + c;
      return { q: `<em>y</em> = ${h}<br>Find the gradient of the curve where <em>x</em> = ${k}.`, text: `y = ${t}. Find dy/dx at x = ${k}.`, ans: [v], tol: 1e-6, form: "a number", marks: 3,
        steps: [`d<em>y</em>/d<em>x</em> = ${poly([[3 * a, 2], [2 * b, 1], [c, 0]])[0]}`, `Put in <em>x</em> = ${k}: ${3 * a}(${k})<sup>2</sup> ${2 * b < 0 ? "−" : "+"} ${Math.abs(2 * b)}(${k}) ${c < 0 ? "−" : "+"} ${Math.abs(c)}`, `= ${v}`] };
    } },
    stationary: { name: "Stationary points", level: "A-level", make() {
      const p = nz(-6, 6), q = ri(-9, 9), b = -2 * p, c = p * p + q, [h, t] = poly([[1, 2], [b, 1], [c, 0]]);
      return { q: `Find the coordinates of the minimum point of <em>y</em> = ${h}.`, text: `Find the minimum point of y = ${t}.`, ans: [p, q], tol: 1e-6, form: "x, y", marks: 4,
        steps: [`d<em>y</em>/d<em>x</em> = 2<em>x</em> ${b < 0 ? "−" : "+"} ${Math.abs(b)}`, `Set it to 0: <em>x</em> = ${p}`, `<em>y</em> = ${p}<sup>2</sup> ${b < 0 ? "−" : "+"} ${Math.abs(b)}(${p}) ${c < 0 ? "−" : "+"} ${Math.abs(c)} = ${q}`, `Minimum at (${p}, ${q})`] };
    } },
    integrate: { name: "Definite integrals", level: "A-level", make() {
      const a = nz(-3, 6), b = ri(-6, 6), c = ri(-6, 6), lo = ri(-2, 2), hi = lo + ri(1, 3), [h, t] = poly([[a, 2], [b, 1], [c, 0]]);
      const F = (x) => (a * x ** 3) / 3 + (b * x * x) / 2 + c * x, v = F(hi) - F(lo), n = Math.round(v * 6);
      return { q: `Find ∫<sub>${lo}</sub><sup>${hi}</sup> (${h}) d<em>x</em>`, text: `Integrate ${t} from ${lo} to ${hi}.`, ans: [v], tol: 1e-4, form: "exact, like 38/3, or a decimal", marks: 4,
        steps: [`Integrate each term: ${a === 3 ? "" : frac(a, 3)}<em>x</em><sup>3</sup> ${b < 0 ? "−" : "+"} ${frac(Math.abs(b), 2)}<em>x</em><sup>2</sup> ${c < 0 ? "−" : "+"} ${Math.abs(c)}<em>x</em>`, `Top limit minus bottom limit: F(${hi}) − F(${lo})`, `= ${frac(n, 6)}`] };
    } },
    logs: { name: "Exponentials and logs", level: "A-level", make() {
      const a = ri(2, 9), b = ri(10, 300), v = Math.log(b) / Math.log(a);
      return { q: `Solve ${a}<sup><em>x</em></sup> = ${b}, giving <em>x</em> to 3 significant figures.`, text: `Solve ${a}^x = ${b} to 3 sf.`, ans: [sf3(v)], tol: Math.abs(sf3(v)) * 0.0051, form: "x = …", marks: 2,
        steps: [`Take logs of both sides: <em>x</em> ln ${a} = ln ${b}`, `<em>x</em> = ln ${b} ÷ ln ${a} = ${v.toFixed(5)}… ≈ ${sf3(v)}`] };
    } },
    arithmetic: { name: "Arithmetic series", level: "A-level", make() {
      const a = ri(-10, 20), d = nz(-5, 8), n = ri(10, 40), s = (n / 2) * (2 * a + (n - 1) * d);
      return { q: `An arithmetic series has first term ${a} and common difference ${d}. Find the sum of the first ${n} terms.`, text: `Arithmetic series, a = ${a}, d = ${d}. Sum of first ${n} terms?`, ans: [s], tol: 1e-6, form: "a number", marks: 2,
        steps: [`S<sub>n</sub> = <em>n</em>/2 (2<em>a</em> + (<em>n</em> − 1)<em>d</em>)`, `= ${n}/2 × (${2 * a} + ${n - 1} × ${d}) = ${s}`] };
    } },
    geometric: { name: "Geometric series", level: "A-level", make() {
      const a = ri(2, 40), dd = pick([2, 3, 4, 5]), nn = pick([1, -1]) * ri(1, dd - 1), v = a / (1 - nn / dd);
      return { q: `A geometric series has first term ${a} and common ratio ${frac(nn, dd)}. Find its sum to infinity.`, text: `Geometric series, a = ${a}, r = ${fracT(nn, dd)}. Sum to infinity?`, ans: [v], tol: 1e-4, form: "exact, like 45/2, or a decimal", marks: 2,
        steps: [`|<em>r</em>| < 1, so it converges: S<sub>∞</sub> = <em>a</em> ÷ (1 − <em>r</em>)`, `= ${a} ÷ (1 − ${fracT(nn, dd)}) = ${frac(a * dd, dd - nn)}`] };
    } },
    binomial: { name: "Binomial expansion", level: "A-level", make() {
      const a = ri(1, 4), b = nz(-3, 3), n = ri(4, 8), k = ri(2, Math.min(4, n)), C = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; }, v = C(n, k) * a ** (n - k) * b ** k;
      return { q: `Find the coefficient of <em>x</em><sup>${k}</sup> in the expansion of (${a}${b < 0 ? " − " : " + "}${Math.abs(b) === 1 ? "" : Math.abs(b)}<em>x</em>)<sup>${n}</sup>.`, text: `Coefficient of x^${k} in (${a} ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}x)^${n}?`, ans: [v], tol: 1e-6, form: "a number", marks: 3,
        steps: [`The term is <sup>${n}</sup>C<sub>${k}</sub> × ${a}<sup>${n - k}</sup> × (${b}<em>x</em>)<sup>${k}</sup>`, `= ${C(n, k)} × ${a ** (n - k)} × ${b ** k}`, `= ${v}`] };
    } },
    complex: { name: "Complex numbers", level: "Further", make() {
      const a = nz(-6, 6), b = nz(-6, 6), c = nz(-6, 6), d = nz(-6, 6), re = a * c - b * d, im = a * d + b * c, z = (p, q) => `${p}${q < 0 ? " − " : " + "}${Math.abs(q) === 1 ? "" : Math.abs(q)}<em>i</em>`;
      return { q: `Work out (${z(a, b)})(${z(c, d)}) in the form <em>p</em> + <em>qi</em>.`, text: `Expand (${a} + ${b}i)(${c} + ${d}i) as p + qi.`, ans: [re, im], tol: 1e-6, form: "p, q", marks: 2,
        steps: [`Multiply out: ${a * c} + ${a * d}<em>i</em> + ${b * c}<em>i</em> + ${b * d}<em>i</em><sup>2</sup>`, `<em>i</em><sup>2</sup> = −1, so ${re}${im < 0 ? " − " : " + "}${Math.abs(im)}<em>i</em>`] };
    } },
    matrices: { name: "Matrices", level: "Further", make() {
      const m = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => ri(-5, 6))), [[a, b, c], [d, e, f], [g, h, i]] = m, v = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
      return { q: `Find the determinant of<table class="mx">${m.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</table>`, text: `Determinant of [[${m.map((r) => r.join(", ")).join("], [")}]]`, ans: [v], tol: 1e-6, form: "a number", marks: 3,
        steps: [`Expand along the top row: ${a}(${e}×${i} − ${f}×${h}) − ${b}(${d}×${i} − ${f}×${g}) + ${c}(${d}×${h} − ${e}×${g})`, `= ${a * (e * i - f * h)} − ${b * (d * i - f * g)} + ${c * (d * h - e * g)}`, `= ${v}`] };
    } },
    roots: { name: "Roots of polynomials", level: "Further", make() {
      const a = ri(1, 4), b = ri(-9, 9), c = nz(-9, 9), [h, t] = poly([[a, 2], [b, 1], [c, 0]]), v = (b * b - 2 * a * c) / (a * a);
      return { q: `The roots of ${h} = 0 are α and β. Find α<sup>2</sup> + β<sup>2</sup>.`, text: `Roots of ${t} = 0 are alpha and beta. Find alpha^2 + beta^2.`, ans: [v], tol: 1e-4, form: "exact, or a decimal", marks: 3,
        steps: [`α + β = −<em>b</em>/<em>a</em> = ${frac(-b, a)},  αβ = <em>c</em>/<em>a</em> = ${frac(c, a)}`, `α<sup>2</sup> + β<sup>2</sup> = (α + β)<sup>2</sup> − 2αβ`, `= ${frac(b * b - 2 * a * c, a * a)}`] };
    } },
    vectors: { name: "Vectors", level: "Further", make() {
      const u = [nz(-5, 5), ri(-5, 5), nz(-5, 5)], w = [ri(-5, 5), nz(-5, 5), nz(-5, 5)], dot = u[0] * w[0] + u[1] * w[1] + u[2] * w[2], L = (v) => Math.hypot(...v), ang = (Math.acos(dot / (L(u) * L(w))) * 180) / Math.PI;
      const col = (v) => `<span class="cv">${v.map((x) => `<i>${x}</i>`).join("")}</span>`;
      return { q: `Find the angle between ${col(u)} and ${col(w)}, in degrees to 1 decimal place.`, text: `Angle between (${u.join(", ")}) and (${w.join(", ")}) in degrees to 1 dp.`, ans: [r1(ang)], tol: 0.051, form: "an angle in degrees", marks: 4,
        steps: [`Dot product: ${dot}`, `Lengths: √${u[0] ** 2 + u[1] ** 2 + u[2] ** 2} and √${w[0] ** 2 + w[1] ** 2 + w[2] ** 2}`, `cos θ = ${dot} ÷ (${L(u).toFixed(3)} × ${L(w).toFixed(3)})`, `θ = ${r1(ang)}°`] };
    } },
  };
  const LESSONS = {
    linear: "Do the same thing to both sides until <em>x</em> is alone. Move the <em>x</em> terms to the side with more of them, then the numbers to the other side, then divide.",
    quadratic: "Look for two numbers that multiply to the constant and add to the <em>x</em> coefficient. If none are whole, use the formula <em>x</em> = (−<em>b</em> ± √(<em>b</em><sup>2</sup> − 4<em>ac</em>)) ÷ 2<em>a</em>.",
    simultaneous: "Scale one or both equations so one letter has the same coefficient, then add or subtract to get rid of it. Solve for the other letter and substitute back.",
    pythagoras: "In a right-angled triangle the longest side squared equals the other two squared and added: <em>c</em><sup>2</sup> = <em>a</em><sup>2</sup> + <em>b</em><sup>2</sup>.",
    trig: "SOH CAH TOA: sin = opposite ÷ hypotenuse, cos = adjacent ÷ hypotenuse, tan = opposite ÷ adjacent. Label the sides from the angle you know.",
    compound: "Turn the rate into a multiplier (3% becomes 1.03) and raise it to the number of years. Multiply by the starting amount.",
    probability: "Without replacement, the second draw has one fewer item and, if it matched, one fewer of that colour. Multiply along the branches.",
    surds: "Split the number into a square times something with no square factors, and take the square root of the square out the front.",
    differentiate: "Bring the power down to multiply and take one off the power. Constants disappear. Put the <em>x</em> value into the result for the gradient.",
    stationary: "At a stationary point the gradient is zero. Differentiate, set it equal to 0, solve for <em>x</em>, then put <em>x</em> back into the curve for <em>y</em>.",
    integrate: "Add one to the power and divide by the new power. Work out the result at the top limit, then subtract its value at the bottom limit.",
    logs: "Take logs of both sides so the power comes down: <em>a</em><sup><em>x</em></sup> = <em>b</em> becomes <em>x</em> = ln <em>b</em> ÷ ln <em>a</em>.",
    arithmetic: "The sum of the first <em>n</em> terms is <em>n</em>/2 × (2<em>a</em> + (<em>n</em> − 1)<em>d</em>): the number of pairs times the value of each pair.",
    geometric: "When the ratio is between −1 and 1 the terms shrink to nothing and the sum settles at <em>a</em> ÷ (1 − <em>r</em>).",
    binomial: "The term with <em>x</em><sup><em>k</em></sup> in (<em>a</em> + <em>bx</em>)<sup><em>n</em></sup> is <sup><em>n</em></sup>C<sub><em>k</em></sub> <em>a</em><sup><em>n</em>−<em>k</em></sup> (<em>bx</em>)<sup><em>k</em></sup>. Keep the sign of <em>b</em> inside the bracket.",
    complex: "Multiply out like ordinary brackets, then replace <em>i</em><sup>2</sup> with −1 and collect the real and imaginary parts.",
    matrices: "For a 3 × 3 determinant, go along the top row: each entry times the 2 × 2 determinant left when you cover its row and column, with signs + − +.",
    roots: "For <em>ax</em><sup>2</sup> + <em>bx</em> + <em>c</em>, the roots add to −<em>b</em>/<em>a</em> and multiply to <em>c</em>/<em>a</em>. Rewrite what you're asked for using those two.",
    vectors: "cos θ = (<b>a</b> · <b>b</b>) ÷ (|<b>a</b>| |<b>b</b>|). The dot product multiplies matching parts and adds them.",
  };
  const SUBJECTS = { "GCSE Maths": ["GCSE"], "A-level Maths": ["GCSE", "A-level"], "Further Maths": ["A-level", "Further"] };
  window.QS = { T, LESSONS, SUBJECTS, make(key) { const g = T[key]; const o = g.make(); return { key, topic: g.name, level: g.level, ...o }; } };
})();
