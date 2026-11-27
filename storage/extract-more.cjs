const fs = require("fs");
const p =
  "C:/Users/KOMINFO/.cursor/projects/c-laragon-www-raksa-jaya/agent-transcripts/e4d76f9e-fc08-4e97-a8a9-1dcba81f4f72/e4d76f9e-fc08-4e97-a8a9-1dcba81f4f72.jsonl";
const lines = fs.readFileSync(p, "utf8").split(/\n/).filter(Boolean);
const obj = JSON.parse(lines[0]);
const text = obj.message.content[0].text;
const markers = [
  "## 2.",
  "## 3.",
  "## 4.",
  "## 5.",
  "## 6.",
  "## 7.",
  "## 8.",
  "## 9.",
  "WARNA",
  "WhatsApp",
  "logo",
];
function sliceBetween(startLabel, endLabel) {
  const a = text.indexOf(startLabel);
  const b = text.indexOf(endLabel, a + startLabel.length);
  return text.slice(a, b > a ? b : a + 4000);
}
const out = [];
out.push("===== HEADINGS =====");
const re = /^#{1,3} .+$/gm;
let m;
while ((m = re.exec(text))) out.push(m[0]);
out.push("\n===== 2 to 10 =====");
const a = text.indexOf("## 2.");
const b = text.indexOf("## 11.");
out.push(text.slice(a, b));
fs.writeFileSync("C:/laragon/www/raksa-jaya/storage/prompt-early.txt", out.join("\n"));

const summaries = [];
lines.forEach((line, idx) => {
  let row;
  try {
    row = JSON.parse(line);
  } catch (e) {
    summaries.push(idx + " PARSE FAIL " + line.slice(0, 80));
    return;
  }
  const role = row.role || row.type || "?";
  let t = "";
  const content = row.message && row.message.content;
  if (Array.isArray(content)) {
    t = content
      .filter((x) => x.type === "text")
      .map((x) => x.text)
      .join("\n");
  }
  summaries.push("\n===== LINE " + idx + " role=" + role + " len=" + t.length + " =====\n" + t.slice(0, 1800));
});
fs.writeFileSync("C:/laragon/www/raksa-jaya/storage/transcript-summaries.txt", summaries.join("\n"));
console.log("done", lines.length);
