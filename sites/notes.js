/* node site/notes.js  (build.js runs it too)
   Makes ask/notes.json, the public copy of the todo, bug, fix and idea notes for /ask.
   It's a tidied copy: no Discord handles, no "moved from" remarks, and no line that names
   someone else's repo or work. If the notes folder isn't on this PC, the last copy is kept. */
const fs = require("fs"), path = require("path"), os = require("os");
const DIR = process.env.UP_NOTES || path.join(os.homedir(), "discord-ai", "notes"), OUT = path.join(__dirname, "..", "ask", "notes.json");
const FILES = { todo: "todo.md", bugs: "bugs.md", fixes: "fixes.md", ideas: "ideas.md" };
const others = /github\.com\/(?!upwraps\b)|PointOfPressure|\bcopy over\b/i;
function tidy(text) {
  return text.replace(/@[\w.]+/g, "").replace(/\(moved from [^)]*\)/gi, "").replace(/\bcopy of [\w ]+?'s look/gi, "").replace(/\s+:/g, ":")
    .replace(/\bcompkrx website\b/gi, "old GitHub website").replace(/\s*·\s*(?=·|$)/g, "").replace(/\s{2,}/g, " ").replace(/^[\s·,:]+|[\s·,:]+$/g, "");
}
function read(file) {
  const out = [];
  for (const line of fs.readFileSync(path.join(DIR, file), "utf8").split(/\r?\n/)) {
    const m = line.match(/^- (?:\[( |x)\] )?([TBFIN]\d+)\s*·\s*(\d{4}-\d{2}-\d{2})?\s*·?\s*(.*)$/i); if (!m) continue;
    const rest = m[4].replace(/^(?:@[\w.]+\s*·\s*)+/, "");
    if (others.test(rest)) continue;
    const text = tidy(rest); if (text) out.push({ id: m[2].toUpperCase(), done: m[1] === "x", date: m[3] || "", text });
  }
  return out;
}
function build() {
  if (!fs.existsSync(DIR)) return console.log("notes: no notes folder here, keeping ask/notes.json as it is");
  const data = { updated: new Date().toISOString().slice(0, 10) };
  for (const [k, f] of Object.entries(FILES)) data[k] = fs.existsSync(path.join(DIR, f)) ? read(f) : [];
  const json = JSON.stringify(data, null, 1) + "\n";
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, "utf8") !== json) { fs.writeFileSync(OUT + ".tmp", json); fs.renameSync(OUT + ".tmp", OUT); }
  console.log(`notes: ${Object.keys(FILES).map((k) => data[k].length + " " + k).join(", ")}`);
}
if (require.main === module) build(); else module.exports = build;
