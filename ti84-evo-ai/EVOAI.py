# EVOAI - offline AI helper for the TI-84 Evo
# Runs in the Python App. No internet needed.
# Type "help" for what it can do, "bye" to quit.
from math import *
import math
import random

W = 26
mem = {"name": "", "ans": 0}

def wrap(t):
  out = []
  for para in t.split("\n"):
    line = ""
    for w in para.split(" "):
      if line == "":
        line = w
      elif len(line) + 1 + len(w) <= W:
        line = line + " " + w
      else:
        out.append(line)
        line = w
    out.append(line)
  return out

def say(t):
  for l in wrap(t):
    print(l)

def fmt(x):
  if isinstance(x, bool):
    return str(x)
  if not isinstance(x, (int, float)):
    try:
      return fmt(x.real) + ("+" if x.imag >= 0 else "-") + fmt(abs(x.imag)) + "i"
    except:
      return str(x)
  try:
    if x == int(x) and abs(x) < 1e12:
      return str(int(x))
  except:
    return str(x)
  return "{:.6g}".format(x)

FUNCS = ["asin", "acos", "atan", "sinh", "cosh", "tanh",
         "sqrt", "sin", "cos", "tan", "log10", "log",
         "ln", "exp", "abs", "floor", "ceil", "pi",
         "fact", "rad", "deg", "e"]

def ln(x):
  return log(x)

def fact(n):
  n = int(n)
  r = 1
  for i in range(2, n + 1):
    r = r * i
  return r

def rad(d):
  return radians(d)

def deg(r):
  return degrees(r)

def lg10(x):
  return log(x) / log(10)

ENV = {"ln": ln, "abs": abs, "fact": fact, "rad": rad,
       "deg": deg, "log10": lg10}
for nm in ("sin", "cos", "tan", "asin", "acos", "atan",
           "sqrt", "log", "exp", "floor", "ceil", "pi", "e",
           "sinh", "cosh", "tanh", "log10"):
  if hasattr(math, nm):
    ENV[nm] = getattr(math, nm)

def leftover(s, allow_x):
  t = s
  for f in FUNCS:
    t = t.replace(f, " ")
  for c in t:
    if c.isalpha():
      if allow_x and c == "x":
        continue
      return True
  return False

def prep(s):
  s = s.lower().replace(" ", "").replace("^", "**")
  s = s.replace("ans", "(" + repr(mem["ans"]) + ")")
  # n! -> fact(n)
  while "!" in s:
    i = s.find("!")
    j = i - 1
    if j >= 0 and s[j] == ")":
      d = 0
      while j >= 0:
        if s[j] == ")":
          d += 1
        elif s[j] == "(":
          d -= 1
          if d == 0:
            break
        j -= 1
    else:
      while j >= 0 and (s[j].isdigit() or s[j] == "."):
        j -= 1
      j += 1
    s = s[:j] + "fact(" + s[j:i] + ")" + s[i + 1:]
  # implicit multiply: 2x, 2(, )(, )x, x(
  out = ""
  for k in range(len(s)):
    c = s[k]
    if k > 0:
      p = s[k - 1]
      sci = c == "e" and p.isdigit() and k + 1 < len(s) and (
        s[k + 1].isdigit() or (s[k + 1] in "+-" and k + 2 < len(s)
        and s[k + 2].isdigit()))
      if sci or out.endswith("log10"):
        pass
      elif (p.isdigit() or p == ")") and (c.isalpha() or c == "("):
        out += "*"
      elif p == ")" and c.isdigit():
        out += "*"
      elif p == "x" and (c == "(" or c.isdigit()):
        if not out.endswith("e") and not out.endswith("ex"):
          out += "*"
    out += c
  return out

def ev(s):
  try:
    return eval(s, ENV)
  except TypeError:
    return eval(s)

def calc(s):
  return ev(s)

def is_math(s):
  t = s.lower().replace(" ", "")
  if t == "":
    return False
  has_num = False
  for c in t:
    if c.isdigit():
      has_num = True
  if not has_num and "pi" not in t:
    return False
  if leftover(t.replace("ans", ""), False):
    return False
  for c in t:
    if not (c.isalpha() or c.isdigit() or c in "+-*/^().!%,"):
      return False
  return True

def fx(expr):
  return ev("lambda x:" + prep(expr))

def solve(q):
  if "=" in q:
    a, b = q.split("=", 1)
  else:
    a, b = q, "0"
  if b.strip() == "":
    b = "0"
  fa = fx(a)
  fb = fx(b)
  def g(x):
    return fa(x) - fb(x)
  roots = []
  lo = -100.0
  step = 0.25
  try:
    prev = g(lo)
  except:
    prev = None
  x = lo
  while x < 100:
    nx = x + step
    try:
      cur = g(nx)
    except:
      cur = None
    if prev is not None and cur is not None:
      if prev == 0:
        roots.append(x)
      elif prev * cur < 0:
        a1, b1, ga = x, nx, prev
        for _ in range(50):
          m = (a1 + b1) / 2
          gm = g(m)
          if ga * gm <= 0:
            b1 = m
          else:
            a1, ga = m, gm
        r = (a1 + b1) / 2
        if abs(g(r)) < 1e-6:
          roots.append(r)
    prev = cur
    x = nx
  clean = []
  for r in roots:
    r = round(r, 6)
    if r == 0:
      r = 0.0
    ok = True
    for c in clean:
      if abs(c - r) < 1e-4:
        ok = False
    if ok:
      clean.append(r)
  return clean

def deriv(expr, at):
  f = fx(expr)
  h = 1e-4
  return (f(at + h) - f(at - h)) / (2 * h)

def integ(expr, a, b):
  f = fx(expr)
  n = 200
  h = (b - a) / n
  s = f(a) + f(b)
  for i in range(1, n):
    s += (4 if i % 2 else 2) * f(a + i * h)
  return s * h / 3

def factor(n):
  n = int(n)
  fs = []
  d = 2
  while d * d <= n:
    while n % d == 0:
      fs.append(d)
      n //= d
    d += 1
  if n > 1:
    fs.append(n)
  return fs

def gcd2(a, b):
  a, b = abs(int(a)), abs(int(b))
  while b:
    a, b = b, a % b
  return a

UNITS = {
  "mm": ("L", 0.001), "cm": ("L", 0.01), "m": ("L", 1),
  "km": ("L", 1000), "in": ("L", 0.0254), "ft": ("L", 0.3048),
  "yd": ("L", 0.9144), "mi": ("L", 1609.344),
  "mg": ("M", 0.001), "g": ("M", 1), "kg": ("M", 1000),
  "oz": ("M", 28.3495), "lb": ("M", 453.592),
  "ml": ("V", 0.001), "l": ("V", 1), "gal": ("V", 3.78541),
  "cup": ("V", 0.236588), "qt": ("V", 0.946353),
  "s": ("T", 1), "min": ("T", 60), "h": ("T", 3600),
  "hr": ("T", 3600), "day": ("T", 86400),
  "mph": ("S", 0.44704), "kph": ("S", 0.277778),
  "m/s": ("S", 1),
}
ALIAS = {"inch": "in", "inches": "in", "feet": "ft",
  "foot": "ft", "miles": "mi", "mile": "mi", "meters": "m",
  "meter": "m", "pounds": "lb", "pound": "lb", "lbs": "lb",
  "grams": "g", "gram": "g", "kilograms": "kg",
  "kilometers": "km", "liters": "l", "liter": "l",
  "gallons": "gal", "cups": "cup", "hours": "h",
  "minutes": "min", "seconds": "s", "days": "day",
  "yards": "yd", "ounces": "oz", "c": "c", "f": "f",
  "k": "k", "celsius": "c", "fahrenheit": "f"}

def unit(u):
  u = u.lower().strip(".")
  return ALIAS.get(u, u)

def convert(words):
  # [num, unit, to/in, unit]
  try:
    v = float(words[0])
  except:
    return None
  a = unit(words[1])
  b = unit(words[3])
  t = "cfk"
  if a in t and b in t and len(a) == 1 and len(b) == 1:
    if a == "f":
      c = (v - 32) * 5 / 9
    elif a == "k":
      c = v - 273.15
    else:
      c = v
    if b == "f":
      r = c * 9 / 5 + 32
    elif b == "k":
      r = c + 273.15
    else:
      r = c
    return fmt(v) + " " + a.upper() + " = " + fmt(round(r, 4)) + " " + b.upper()
  if a in UNITS and b in UNITS and UNITS[a][0] == UNITS[b][0]:
    r = v * UNITS[a][1] / UNITS[b][1]
    return fmt(v) + " " + a + " = " + fmt(round(r, 6)) + " " + b
  return "I can't convert " + a + " to " + b + "."

KB = [
 (("quadratic", "formula"), "x = (-b +/- sqrt(b^2-4ac)) / 2a\nTry: quad 1 -5 6"),
 (("pythagorean", "pythag", "hypotenuse"), "a^2 + b^2 = c^2\nc is the side across from the right angle."),
 (("area", "circle"), "Area = pi*r^2\nCircumference = 2*pi*r"),
 (("circumference",), "C = 2*pi*r = pi*d"),
 (("area", "triangle"), "Area = (1/2)*base*height"),
 (("area", "trapezoid"), "Area = (a+b)/2 * h"),
 (("volume", "sphere"), "V = (4/3)*pi*r^3"),
 (("volume", "cylinder"), "V = pi*r^2*h"),
 (("volume", "cone"), "V = (1/3)*pi*r^2*h"),
 (("slope",), "m = (y2-y1)/(x2-x1)\nLine: y = mx + b"),
 (("distance", "formula"), "d = sqrt((x2-x1)^2+(y2-y1)^2)"),
 (("midpoint",), "M = ((x1+x2)/2, (y1+y2)/2)"),
 (("soh", "cah", "toa", "trig", "sohcahtoa"), "sin = opp/hyp\ncos = adj/hyp\ntan = opp/adj"),
 (("unit", "circle"), "30deg: (sqrt3/2, 1/2)\n45deg: (sqrt2/2, sqrt2/2)\n60deg: (1/2, sqrt3/2)"),
 (("derivative", "rules", "power", "differentiate"), "Power: d/dx x^n = n*x^(n-1)\nTry: deriv x^3 at 2"),
 (("chain", "rule"), "d/dx f(g(x)) = f'(g(x))*g'(x)"),
 (("product", "rule"), "(fg)' = f'g + fg'"),
 (("quotient", "rule"), "(f/g)' = (f'g - fg')/g^2"),
 (("integral", "integrate", "antiderivative"), "x^n -> x^(n+1)/(n+1) + C\nTry: integ x^2 from 0 to 3"),
 (("log", "rules", "logarithm"), "log(ab)=log a+log b\nlog(a/b)=log a-log b\nlog(a^n)=n log a"),
 (("exponent", "rules"), "a^m*a^n=a^(m+n)\na^m/a^n=a^(m-n)\n(a^m)^n=a^(mn)\na^0=1"),
 (("mean", "average"), "Mean = sum / count.\nTry: mean 4 8 15 16"),
 (("median",), "Middle value when sorted.\nTry: median 3 9 1 7"),
 (("standard", "deviation"), "How spread out data is.\nTry: sd 2 4 4 4 5 5 7 9"),
 (("probability",), "P = good outcomes / total outcomes. P(A and B) = P(A)*P(B) if independent."),
 (("force", "newton", "f=ma"), "F = m*a  (newtons)\nWeight = m*9.8"),
 (("velocity", "speed"), "v = distance / time\nv = v0 + a*t"),
 (("kinematics", "acceleration"), "v = v0 + at\nx = v0*t + at^2/2\nv^2 = v0^2 + 2ax"),
 (("density",), "density = mass / volume"),
 (("ohm", "ohms", "voltage", "resistance"), "V = I*R"),
 (("energy", "kinetic"), "KE = (1/2)mv^2\nPE = mgh"),
 (("gravity",), "g = 9.8 m/s^2 on Earth."),
 (("light",), "Speed of light c = 3.00e8 m/s"),
 (("photosynthesis",), "6CO2 + 6H2O + light -> C6H12O6 + 6O2"),
 (("mitosis",), "Prophase, Metaphase, Anaphase, Telophase (PMAT)."),
 (("dna",), "Double helix. Bases pair A-T and C-G."),
 (("cell", "organelles", "mitochondria"), "Mitochondria = energy. Nucleus = DNA. Ribosome = makes protein."),
 (("water", "h2o"), "H2O: 2 hydrogen, 1 oxygen."),
 (("mole", "avogadro"), "1 mol = 6.022e23 particles"),
 (("pemdas", "order", "operations"), "Parentheses, Exponents, Multiply/Divide, Add/Subtract (left to right)."),
 (("percent",), "part/whole*100\nTry: 15% of 80 -> 0.15*80"),
 (("scientific", "notation"), "a x 10^n with 1<=a<10. Type 3e8 for 3x10^8."),
 (("prime",), "Only divisible by 1 and itself. Try: prime 97"),
 (("study", "tips", "tip"), "Study in 25 min blocks, quiz yourself, sleep well, explain it out loud."),
 (("test", "exam", "anxiety", "nervous"), "Breathe slow, start with easy ones, skip and come back. You got this."),
 (("essay", "write", "writing"), "Hook, thesis, 3 body points with evidence, conclusion that restates."),
 (("joke", "funny"), "JOKES"),
 (("hi", "hello", "hey", "yo", "sup"), "HELLO"),
 (("who", "are", "you", "what"), "I'm Evo AI, an offline helper living on your TI-84 Evo."),
 (("thanks", "thank", "ty"), "Anytime!"),
 (("bored",), "Try: roll, flip, or random 1 100. Or ask me a joke."),
]

JOKES = ["Why was 6 afraid of 7? Because 7 8 9.",
  "Parallel lines have so much in common. Too bad they'll never meet.",
  "I'd tell a chemistry joke but I know I won't get a reaction.",
  "Why did the student eat his homework? The teacher said it was a piece of cake.",
  "Dear Algebra, stop asking us to find your x. She's not coming back."]

NOPE = ["Not sure. Type help to see what I can do.",
  "I don't know that one yet. Try a formula or a math problem.",
  "Hmm, I can't answer that offline. Try: help"]

def nums(ws):
  out = []
  for w in ws:
    try:
      out.append(float(calc(prep(w))))
    except:
      pass
  return out

def kb(t):
  ws = t.replace("?", " ").replace(",", " ").replace(".", " ").split()
  best, bs = None, 0
  for keys, ans in KB:
    sc = 0
    for k in keys:
      if k in ws:
        sc += 1
    if sc > bs:
      best, bs = ans, sc
  return best

HELP = ("Ask anything math, e.g.\n"
  "2(3+4)^2   sqrt(50)\n"
  "solve x^2-5x+6=0\n"
  "quad 1 -5 6\n"
  "deriv x^3 at 2\n"
  "integ x^2 from 0 to 3\n"
  "5 km to mi   98 f to c\n"
  "factor 84  prime 97\n"
  "gcd 12 18  lcm 4 6\n"
  "mean 1 2 3  sd 2 4 6\n"
  "roll  flip  random 1 10\n"
  "Or ask: quadratic formula, chain rule, mitosis, study tips, joke\n"
  "bye = quit")

def reply(raw):
  t = raw.strip()
  low = t.lower()
  ws = low.split()
  if low == "":
    return ""
  w0 = ws[0]
  t = low
  if low in ("help", "?", "menu"):
    return HELP
  if low.startswith("my name is "):
    mem["name"] = raw.strip()[11:].strip().split(" ")[0]
    return "Nice to meet you, " + mem["name"] + "!"
  if w0 == "solve":
    q = t[5:].strip()
    rs = solve(q)
    if not rs:
      return "No real x found in -100 to 100."
    s = ""
    for r in rs[:6]:
      s += "x = " + fmt(r) + "\n"
    mem["ans"] = rs[0]
    return s.strip()
  if w0 == "quad" and len(ws) == 4:
    a, b, c = nums(ws[1:])
    if a == 0:
      return "a can't be 0."
    d = b * b - 4 * a * c
    if d >= 0:
      r1 = (-b + sqrt(d)) / (2 * a)
      r2 = (-b - sqrt(d)) / (2 * a)
      mem["ans"] = r1
      return "D = " + fmt(d) + "\nx = " + fmt(r1) + "\nx = " + fmt(r2)
    re_ = -b / (2 * a)
    im = sqrt(-d) / (2 * abs(a))
    return "D = " + fmt(d) + " (complex)\nx = " + fmt(re_) + " +/- " + fmt(im) + "i"
  if w0 == "deriv" and " at " in low:
    i = t.rfind(" at ")
    ex, at = t[5:i], t[i + 4:]
    v = deriv(ex.strip(), float(calc(prep(at))))
    v = round(v, 5)
    mem["ans"] = v
    return "f'(" + at.strip() + ") ~ " + fmt(v)
  if w0 == "integ" and " from " in low and " to " in low:
    ex, rest = t[5:].split(" from ", 1)
    a, b = rest.split(" to ", 1)
    v = integ(ex.strip(), float(calc(prep(a))), float(calc(prep(b))))
    v = round(v, 6)
    mem["ans"] = v
    return "Integral ~ " + fmt(v)
  if len(ws) == 4 and ws[2] in ("to", "in"):
    r = convert(ws)
    if r:
      return r
  if w0 == "factor" and len(ws) == 2:
    n = int(float(ws[1]))
    if n < 2:
      return "Pick a whole number > 1."
    return fmt(n) + " = " + " x ".join([str(f) for f in factor(n)])
  if w0 == "prime" and len(ws) == 2:
    n = int(float(ws[1]))
    if n > 1 and len(factor(n)) == 1:
      return fmt(n) + " is prime."
    return fmt(n) + " is not prime."
  if w0 in ("gcd", "gcf") and len(ws) == 3:
    return "GCD = " + str(gcd2(ws[1], ws[2]))
  if w0 == "lcm" and len(ws) == 3:
    a, b = int(ws[1]), int(ws[2])
    return "LCM = " + str(abs(a * b) // gcd2(a, b))
  if w0 in ("mean", "avg", "average", "median", "sd") and len(ws) > 2:
    v = nums(ws[1:])
    if v:
      n = len(v)
      m = sum(v) / n
      if w0 == "median":
        s = sorted(v)
        md = s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2
        return "Median = " + fmt(md)
      if w0 == "sd":
        sp = sqrt(sum([(x - m) ** 2 for x in v]) / n)
        ss = sqrt(sum([(x - m) ** 2 for x in v]) / (n - 1)) if n > 1 else 0
        return "Pop sd = " + fmt(round(sp, 6)) + "\nSample sd = " + fmt(round(ss, 6))
      return "Mean = " + fmt(round(m, 6))
  if w0 == "roll":
    return "You rolled a " + str(random.randint(1, 6)) + "."
  if w0 == "flip":
    return random.choice(["Heads!", "Tails!"])
  if w0 == "random" and len(ws) == 3:
    return str(random.randint(int(ws[1]), int(ws[2])))
  if "% of" in low:
    p, rest = low.split("% of", 1)
    try:
      v = float(calc(prep(p))) / 100 * float(calc(prep(rest)))
      mem["ans"] = v
      return fmt(v)
    except:
      pass
  if is_math(t):
    v = calc(prep(t))
    mem["ans"] = v
    return "= " + fmt(v)
  a = kb(low)
  if a == "JOKES":
    return random.choice(JOKES)
  if a == "HELLO":
    n = mem["name"]
    return "Hey" + (" " + n if n else "") + "! Ask me math, science, or type help."
  if a:
    return a
  return random.choice(NOPE)

say("== EVO AI ==")
say("Offline helper. Type help for ideas, bye to quit.")
while True:
  try:
    q = input("> ")
  except:
    break
  if q.strip().lower() in ("bye", "quit", "exit", "q"):
    say("Bye! Run EVOAI again anytime.")
    break
  try:
    r = reply(q)
  except ZeroDivisionError:
    r = "Can't divide by zero."
  except Exception:
    r = "Couldn't read that. Type help for examples."
  if r:
    say(r)
