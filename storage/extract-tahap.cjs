const fs = require("fs");
const p =
  "C:/Users/KOMINFO/.cursor/projects/c-laragon-www-raksa-jaya/agent-transcripts/e4d76f9e-fc08-4e97-a8a9-1dcba81f4f72/e4d76f9e-fc08-4e97-a8a9-1dcba81f4f72.jsonl";
const lines = fs.readFileSync(p, "utf8").split(/\n/).filter(Boolean);
console.log("lines", lines.length);
const obj = JSON.parse(lines[0]);
const text = obj.message.content[0].text;
const i = text.toUpperCase().indexOf("TAHAP 4");
const chunk = text.slice(Math.max(0, i - 800), i + 6000);
fs.writeFileSync("C:/laragon/www/raksa-jaya/storage/tahap4-extract.txt", chunk);
const last = JSON.parse(lines[lines.length - 1]);
const c = last.message.content;
const t = c
  .map((x) => (x.type === "text" ? x.text : "[" + x.type + "]"))
  .join("\n");
fs.writeFileSync("C:/laragon/www/raksa-jaya/storage/last-msg.txt", t.slice(0, 8000));
console.log("last role", last.role, "textlen", t.length);
