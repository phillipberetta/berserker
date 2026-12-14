const DEMO={"schema":"kusanagi/0.1","sources":[{"id":"DEMO-S","title":"Fictional example only","url":null,"publication":null,"verified":null,"locator":"Synthetic test"}],"findings":[{"id":"DEMO-F","title":"Example: transfer completed; reconciliation unresolved","sourceIds":["DEMO-S"],"status":"Synthetic demonstration","observation":"A fictional servicer reports a completed transfer.","inference":"Whether an existing correction request was performed remains unresolved.","missing":"Before/after account records and correction confirmation","remedy":"Compare records; request reconciliation if a mismatch is documented.","route":null,"lawfulCashFlow":null,"operationalCashFlow":null}]};

const el = id => document.getElementById(id);
const noteFields = [...el("notes").querySelectorAll("textarea,input")];
let workspace = combine([], []), selected = null, version = 0, prepared = null;
const notes = new Map(), finished = new Set();
let plan = [], mine = false;
const limit = 20 * 1024 * 1024;
function status(message, error = false) {
  el("status").textContent = message;
  el("status").classList.toggle("error", error);
}
async function hash(bytes) {
  try {
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  } catch { return null; }
}
function invalidate() {
  prepared = null;
  el("download").disabled = el("manifest").disabled = el("output").hidden = true;
  el("output").textContent = el("hashStatus").textContent = "";
}
function syncList() {
  el("mine").textContent = "My list · " + plan.length;
  el("all").setAttribute("aria-pressed", String(!mine));
  el("mine").setAttribute("aria-pressed", String(mine));
  const term = el("search").value.trim().toLowerCase();
  const kind = el("kind").value;
  const list = el("list");
  const items = mine ? plan : workspace.records;
  const matches = items.filter(r => (!kind || kind === r.kind) && r.search.includes(term));
  el("count").textContent = matches.length + " of " + items.length + (mine ? " planned" : " records")
    + (selected && !matches.includes(selected) ? " · Open record outside list" : "");
  list.replaceChildren();
  for (const r of matches) {
    const button = document.createElement("button");
    const label = document.createElement("span");
    const position = plan.indexOf(r);
    label.textContent = [position >= 0 ? "#" + (position + 1) : "", r.kind,
      r.data.id || r.name.match(/^\d{4}-\d\d-\d\d/)?.[0], finished.has(r) ? "Reviewed" : "",
      workspace.files.get(r.name).synthetic ? "Fictional" : ""].filter(Boolean).join(" · ");
    button.append(label, r.title);
    button.title = r.name + " " + r.locator;
    button.setAttribute("aria-current", String(r === selected));
    button.onclick = () => {
      choose(r);
      el("title").focus({preventScroll:true});
      if (matchMedia("(max-width:820px)").matches) el("record").scrollIntoView();
    };
    list.append(button);
  }
  if (!matches.length) list.textContent = mine && !plan.length ? "Nothing scheduled. Add a record from All records." :
    items.length ? "No matches. Try clearing your filters." : "Waiting for files.";
  if (!selected) return;
  const pos = plan.indexOf(selected);
  el("pin").textContent = pos < 0 ? "Add to my list" : "Remove from list";
  el("earlier").hidden = pos <= 0;
  el("finish").textContent = finished.has(selected) ? "Reopen review" : "Finish review";
  el("badge").textContent = [selected.kind, finished.has(selected) ? "Reviewed locally" : "",
    workspace.files.get(selected.name).synthetic ? "Fictional" : "", pos >= 0 ? "#" + (pos+1) : ""].filter(Boolean).join(" · ");
}
function tab(onlyPlan) {
  mine = onlyPlan;
  el("search").value = el("kind").value = "";
  syncList();
  el("list").scrollTop = 0;
}
el("mine").onclick = () => tab(true);
el("all").onclick = () => tab(false);
el("search").oninput = el("kind").onchange = syncList;
el("pin").onclick = () => {
  if (plan.includes(selected)) plan = plan.filter(r => r !== selected);
  else { plan.push(selected); finished.delete(selected); }
  syncList();
};
el("earlier").onclick = () => {
  const i = plan.indexOf(selected);
  if (i > 0) [plan[i-1], plan[i]] = [plan[i], plan[i-1]];
  syncList();
};
el("finish").onclick = () => {
  if (finished.has(selected)) finished.delete(selected);
  else { finished.add(selected); plan = plan.filter(r => r !== selected); }
  syncList();
};
function show(label, value, fold = false) {
  if (value === undefined) return;
  const h = document.createElement(fold ? "summary" : "h3");
  const structured = value !== null && typeof value === "object";
  const body = document.createElement(structured ? "pre" : "div");
  h.textContent = label;
  body.textContent = structured ? JSON.stringify(value, null, 2) : (value ?? "Unknown (null)");
  if (structured) body.tabIndex = 0;
  const box = el("facts");
  if (fold) {
    const details = document.createElement("details");
    details.append(h,body);
    box.append(details);
  } else box.append(h,body);
  return body;
}
function choose(r) {
  invalidate();
  selected = r;
  syncList();
  el("record").hidden = !r;
  el("empty").hidden = !!r;
  el("facts").replaceChildren();
  for (const item of document.querySelectorAll("#record details")) item.open = false;
  for (const input of noteFields) input.value = notes.get(r)?.[input.id] ?? "";
  if (!r) {
    for (const key of ["title","origin","digest","timeResult","badge"]) el(key).textContent = "";
    return;
  }
  const f = workspace.files.get(r.name);
  const d = r.data;
  el("title").textContent = r.title;
  el("origin").textContent = [r.name, d.id, f.reviewed || d.reviewed || d.recovered || f.created].filter(Boolean).join(" · ");
  el("digest").textContent = [f.schema + "  " + r.locator, "SHA-256 " + (f.sha256 ?? "unavailable"),
    ...workspace.checks.filter(c=>c.name===r.name).map(c=>c.manifest + " · " + c.status),
    "Fingerprints identify file bytes. They do not authenticate an author or underlying source."].join("\n");
  if (r.kind === "Setting") {
    show("Scope", d.status);
    show("Review question", "What was knowable here at the decision date? Trace each report to its source before treating it as independent.");
  } else if (r.kind === "Memo") {
    const memo = show("Memo · plain text", d);
    memo.className = "memo";
    memo.tabIndex = 0;
  } else {
    if (r.kind === "Finding" || r.kind === "Evidence" || r.kind === "Comparison") {
      for (const [k,title] of Object.entries({status:"Status",entity:"Entity",eventDate:"Event date",
        publicationDate:"Publication date",effectiveDate:"Effective date",eventClassification:"Classification",
        classification:"Classification",extends:"Predecessors as cited",observation:"Observation",
        observations:"Observations",comparisons:"Comparisons",derived:"Derived values",measuredOutcomes:"Measured outcomes",
        inference:"Inference",missing:"Missing evidence",unresolved:"Unresolved",remedy:"Proposed review",
        materialityTest:"Materiality test",route:"Route",source_lineage:"Source lineage",sources:"Sources"})) {
        show(title, d[k], ["observations","derived","comparisons","source_lineage","sources"].includes(k));
      }
      show("Complete record", d, true);
    } else if (r.kind === "Market") {
      show("Observation", d.value === null ? null : d.value + " " + (d.unit ?? ""));
      show("Observed", d.observed);
      show("Published", d.published);
      show("Source", d.source);
      show("Context", d.note);
      show("Complete record", d, true);
    } else show("Record", d);
    if (r.sources.length) show("Linked sources (" + r.sources.length + ")", r.sources, true);
  }
  showTime();
}
function showTime() {
  try {
    const w = workload(notes.get(selected) || {});
    const fmt = n => n === null ? "unknown" : n + " min";
    el("timeResult").textContent = "Saved after review: " + fmt(w.saved) + " · Retained after extra work: " + fmt(w.retained);
  } catch (e) { el("timeResult").textContent = e.message; }
}
for (const input of noteFields) input.oninput = () => {
  invalidate();
  notes.set(selected, Object.fromEntries(noteFields.map(n => [n.id,n.value])));
  showTime();
};
function adopt(next) {
  workspace = next;
  const types = [...new Set(next.records.map(r => r.kind))].sort();
  el("kind").replaceChildren(new Option("All types",""), ...types.map(t => new Option(t,t)));
  el("search").value = "";
  mine = false;
  el("manifestInfo").textContent = next.checks.map(c => c.name + " · " + c.status).join("\n") || "No checksums loaded.";
  const matched = next.checks.filter(c => c.status === "matched").length;
  status(next.files.size + " files · " + next.records.length + " records · " +
    (next.checks.length ? matched + "/" + next.checks.length + " checksum matches · " : "") + "Local only. No automatic saves.");
  choose(selected || next.records[0]);
}
async function importFiles(entries) {
  const token = ++version;
  let current = "";
  try {
    const total = entries.reduce((sum,f) => sum + f.size, 0);
    requireValue(total <= limit && entries.length <= 1000, "Batch exceeds 20 MiB or 1,000 files");
    status("Reading " + entries.length + " files locally…");
    const batch = [];
    for (const file of entries) {
      current = file.name;
      const bytes = await file.arrayBuffer();
      const raw = new TextDecoder("utf-8",{fatal:true}).decode(bytes);
      const digest = await hash(bytes);
      if (version !== token) return;
      batch.push(parseFile(current, raw, digest));
    }
    current = "";
    const next = combine(workspace.files, batch);
    requireValue([...next.files.values()].reduce((sum,f)=>sum+f.raw.length,0) <= limit, "Workspace capacity exceeded");
    adopt(next);
  } catch (e) {
    if (version === token) status("Batch rejected. Previous records unchanged. " + (current ? current + " · " : "") + e.message,true);
  }
}
el("file").onchange = e => {
  const entries = [...e.target.files];
  e.target.value = "";
  if (entries.length) importFiles(entries);
};
el("demo").onclick = () => {
  version++;
  try {
    const f = parseFile("fictional-example.json", JSON.stringify(DEMO), null, true);
    const next = combine(workspace.files, [f]);
    selected = next.files.get(f.name).records[0];
    adopt(next);
  } catch (e) { status(e.message, true); }
};
el("clear").onclick = () => {
  version++;
  plan = [];
  notes.clear();
  finished.clear();
  selected = null;
  adopt(combine([],[]));
  status("Workspace cleared. Downloaded files remain on disk.");
};
el("preview").onclick = async () => {
  invalidate();
  try {
    const draft = reviewPacket(workspace,selected,notes.get(selected));
    const snapshot = JSON.stringify(draft,null,2) + "\n";
    const p = {snapshot,digest:null};
    prepared = p;
    el("output").textContent = snapshot;
    el("output").hidden = el("download").disabled = false;
    p.digest = await hash(new TextEncoder().encode(snapshot));
    if (prepared !== p) return;
    el("hashStatus").textContent = p.digest ? "SHA-256 " + p.digest : "Fingerprint unavailable.";
    el("manifest").disabled = !p.digest;
  } catch (e) { el("hashStatus").textContent = e.message; }
};
function download(name, data, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data],{type}));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),1000);
}
el("download").onclick = () => {
  if (prepared) download("berserker-review-draft.json",prepared.snapshot,"application/json");
};
el("manifest").onclick = () => {
  if (prepared?.digest) download("berserker-review-draft.sha256",prepared.digest+"  berserker-review-draft.json\n","text/plain");
};
/* SNAPSHOT */
