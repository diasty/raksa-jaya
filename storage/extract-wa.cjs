const fs = require("fs");
const p =
  "C:/Users/KOMINFO/.cursor/projects/c-laragon-www-raksa-jaya/agent-transcripts/e4d76f9e-fc08-4e97-a8a9-1dcba81f4f72/e4d76f9e-fc08-4e97-a8a9-1dcba81f4f72.jsonl";
const lines = fs.readFileSync(p, "utf8").split(/\n/).filter(Boolean);
const text = JSON.parse(lines[0]).message.content[0].text;
const a = text.indexOf("## 15.");
const b = text.indexOf("## 16.");
fs.writeFileSync("C:/laragon/www/raksa-jaya/storage/wa.txt", text.slice(a, b));
console.log("ok", b - a);
