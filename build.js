"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {parseFile, combine} = require("./engine");
const read = name => fs.readFileSync(path.join(__dirname,name),"utf8");

function snapshot(root) {
  const entries = ["seed.json","spot.json",...fs.readdirSync(path.join(root,"evidence"))
    .filter(n => /\.(md|json|sha256)$/i.test(n)).sort().map(n => path.join("evidence",n))];
  const files = entries.map(rel => {
    const src = path.join(root,rel);
    if (!fs.lstatSync(src).isFile()) throw Error("Expected regular file: " + rel);
    const bytes = fs.readFileSync(src);
    const digest = crypto.createHash("sha256").update(bytes).digest("hex");
    const raw = new TextDecoder("utf-8",{fatal:true}).decode(bytes);
    const name = path.basename(rel);
    return {file:parseFile(name, raw, digest), data:[name,bytes.toString("base64")]};
  });
  const w = combine([],files.map(x => x.file));
  if (w.checks.some(c => c.status !== "matched")) throw Error("Incomplete snapshot checks");
  console.log(w.files.size + " files, " + w.records.length + " records, " + w.checks.length + " matching checksums");
  const encoded = JSON.stringify(files.map(x => x.data)).replaceAll("<","\\u003c");
  return "importFiles(" + encoded + ".map(([name,b64]) => new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],name)));";
}
function build(embedded = "") {
  return read("template.html").replace("/* ENGINE */",() => read("engine.js"))
    .replace("/* APP */",() => read("app.js")).replace("/* SNAPSHOT */",() => embedded);
}
if (require.main === module) {
  const [, , root, output] = process.argv;
  if (!root) fs.writeFileSync(path.join(__dirname,"index.html"),build());
  else {
    if (!output) throw Error("Specify a separate output HTML path");
    fs.writeFileSync(output,build(snapshot(root)),{flag:"wx"});
  }
}
module.exports = {build,snapshot};
