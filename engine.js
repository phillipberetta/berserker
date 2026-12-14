"use strict";

const textValue = v => typeof v === "string" && v.trim().length > 0;
const objectValue = v => v !== null && typeof v === "object" && !Array.isArray(v);
function requireValue(ok, message) {
  if (!ok) throw Error(message);
}
function indexById(rows, name) {
  requireValue(Array.isArray(rows), "Missing array: " + name);
  const result = new Map();
  for (const row of rows) {
    requireValue(textValue(row?.id) && !result.has(row.id), "Missing or duplicate ID in " + name);
    result.set(row.id, row);
  }
  return result;
}
function checkLinks(ids, sources) {
  requireValue(Array.isArray(ids) && ids.length && ids.every(id => sources.has(id)), "Invalid source link");
}
function validateLedger(d) {
  requireValue(d?.schema === "kusanagi/0.1", "Expected KUSANAGI 0.1 ledger");
  const sources = indexById(d.sources, "sources");
  const findings = indexById(d.findings, "findings");
  for (const f of findings.values()) {
    requireValue(textValue(f.title), "Missing finding title");
    checkLinks(f.sourceIds, sources);
  }
  for (const key of ["tables", "attachments", "events"]) {
    if (key in d) indexById(d[key], key);
  }
  for (const key of ["metrics", "queue"]) {
    if (key in d) requireValue(Array.isArray(d[key]) && d[key].every(objectValue), "Invalid " + key);
  }
  for (const t of d.tables || []) {
    checkLinks([t.source], sources);
    requireValue(Array.isArray(t.rows) && t.rows.every(objectValue), "Invalid table rows");
  }
  for (const m of d.metrics || []) checkLinks([m.source], sources);
  for (const a of d.attachments || []) checkLinks([a.sourceId], sources);
  return {sources, findings};
}

// Validate the envelope and references without reinterpreting the research.
function validateEvidence(d) {
  requireValue(textValue(d.id) && objectValue(d.observations) && Array.isArray(d.missing), "Incomplete evidence record");
  const sources = indexById(d.sources, "sources");
  requireValue(sources.size && [...sources.values()].every(s => textValue(s.url)), "Missing evidence source");
  if ("extends" in d) requireValue(Array.isArray(d.extends) && d.extends.every(textValue), "Invalid predecessor list");
  function visit(value) {
    if (!value || typeof value !== "object") return;
    if (Object.hasOwn(value, "sourceIds")) checkLinks(value.sourceIds, sources);
    if (Object.hasOwn(value, "sourceId")) checkLinks([value.sourceId], sources);
    Object.values(value).forEach(visit);
  }
  visit(d);
}
function parseJson(raw) {
  return JSON.parse(raw, (_, v) => {
    if (typeof v === "number") requireValue(Number.isFinite(v) && Math.abs(v) <= Number.MAX_SAFE_INTEGER, "Number outside safe range");
    return v;
  });
}
function parseFile(name, raw, sha256, synthetic = false) {
  requireValue(textValue(name) && !/[\\/\x00-\x1f]/.test(name), "Use a single filename");
  requireValue(textValue(raw) && !raw.includes("\0"), "Empty or binary input");
  const file = {name, sha256, synthetic, raw, records: [], checks: []};
  const add = (kind, title, data, locator, sources = []) => {
    const key = JSON.stringify([name, locator]);
    const search = [name, title, locator, JSON.stringify(data), JSON.stringify(sources)].join(" ").toLowerCase();
    file.records.push({key, kind, title, data, locator, sources, search, name});
  };
  if (/\.sha256$/i.test(name)) {
    file.schema = "sha256";
    const seen = new Set();
    for (const line of raw.split(/\r?\n/).filter(s => s.trim())) {
      const m = /^([0-9a-f]{64}) [ *](?:evidence\/)?([^/\\\x00-\x1f]+)$/i.exec(line);
      requireValue(m && !seen.has(m[2]) && /\.(md|json)$/i.test(m[2]), "Invalid or duplicate manifest entry");
      seen.add(m[2]);
      file.checks.push({name: m[2], expected: m[1].toLowerCase()});
    }
  } else if (/\.md$/i.test(name)) {
    file.schema = "markdown";
    const title = /^#\s+(.+)$/m.exec(raw)?.[1].trim() || name;
    add("Memo", title, raw, "/");
  } else {
    requireValue(/\.json$/i.test(name), "Choose JSON, Markdown or SHA-256 files");
    const d = parseJson(raw);
    file.schema = d?.schema;
    switch (d?.schema) {
      case "berserker/settings/0.1":
        requireValue(Array.isArray(d.settings) && d.settings.length && d.settings.every(textValue)
          && new Set(d.settings).size === d.settings.length, "Expected distinct setting labels");
        d.settings.forEach((label, i) => add("Setting", label, {label, status:"Context only. No event or finding established."}, "/settings/" + i));
        break;
      case "kusanagi/0.1": {
        const {sources} = validateLedger(d);
        file.created = d.created ?? null;
        d.findings.forEach((f, i) => add("Finding", f.title, f, "/findings/" + i, f.sourceIds.map(id => sources.get(id))));
        for (const section of ["tables", "metrics", "queue", "sources", "attachments", "events"]) {
          const kind = {tables:"Table", metrics:"Metric", queue:"Research lane", sources:"Source", attachments:"Attachment", events:"Event"}[section];
          (d[section] || []).forEach((row, i) => {
            const id = {tables:row.source, metrics:row.source, attachments:row.sourceId}[section];
            const title = section === "tables" ? [row.entity, row.kind, row.asOf].filter(Boolean).join(" · ") :
              row.title || row.label || row.lane || row.id || kind;
            add(kind, String(title || row.id), row, "/" + section + "/" + i, id ? [sources.get(id)] : []);
          });
        }
        break;
      }
      case "kusanagi/evidence/0.1":
        validateEvidence(d);
        add("Evidence", d.title || d.id, d, "/");
        break;
      case "kusanagi/slm-bridge/0.1":
        requireValue(textValue(d.entity) && textValue(d.security) && Array.isArray(d.comparisons) &&
          Array.isArray(d.unresolved) && ["prior", "current"].every(k => objectValue(d.source_lineage?.[k]) &&
            textValue(d.source_lineage[k].accession)), "Incomplete SLM bridge");
        add("Comparison", d.entity + " · " + d.security, d, "/");
        break;
      case "kusanagi/spot/0.1":
        indexById(d.market, "market");
        requireValue(objectValue(d.policy) && textValue(d.reviewed), "Missing policy or review date");
        file.reviewed = d.reviewed;
        d.market.forEach((m, i) => {
          requireValue(textValue(m.label) && (m.value === null || Number.isFinite(m.value)), "Invalid market observation");
          add("Market", m.label, m, "/market/" + i);
        });
        add("Policy", "Policy, limits and allocation", d.policy, "/policy");
        break;
      default: throw Error("Unsupported KUSANAGI schema");
    }
  }
  return file;
}

// Each import is transactional. IDs belong to a file, never to a global pool.
function combine(previous, incoming) {
  const files = new Map(previous);
  for (const f of incoming) {
    const old = files.get(f.name);
    if (old) {
      requireValue(old.raw === f.raw && old.sha256 === f.sha256 && old.synthetic === f.synthetic,
        "Conflicting filename: " + f.name + ". Rename the new version.");
    } else files.set(f.name, f);
  }
  const checks = [];
  for (const f of files.values()) {
    for (const c of f.checks) {
      const target = files.get(c.name);
      const status = !target ? "missing file" : !target.sha256 ? "hash unavailable" : "matched";
      if (target?.sha256) requireValue(target.sha256 === c.expected, "SHA-256 mismatch: " + c.name);
      checks.push({...c, manifest: f.name, status});
    }
  }
  return {files, checks, records: [...files.values()].flatMap(f => f.records)};
}

function minutes(value) {
  if (value === undefined || value === null || value === "") return null;
  requireValue((typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value))) &&
    Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 1000000,
    "Use whole minutes between 0 and 1,000,000");
  return Number(value);
}
function workload(notes) {
  const [baseline, assisted, review, reassigned] =
    ["baseline", "assisted", "review", "reassigned"].map(k => minutes(notes[k]));
  const saved = [baseline, assisted, review].includes(null) ? null : baseline - assisted - review;
  const retained = saved === null || reassigned === null ? null : saved - reassigned;
  return {baseline, assisted, review, reassigned, saved, retained};
}
function reviewPacket(workspace, record, notes = {}) {
  const f = workspace.files.get(record.name);
  requireValue(f?.records.includes(record), "Unknown record");
  const provenance = {name:f.name, schema:f.schema, locator:record.locator, sha256:f.sha256, synthetic:f.synthetic,
    created:f.created, reviewed:f.reviewed, checks:workspace.checks.filter(c => c.name === f.name)};
  const research = record.kind === "Finding" ? {finding:record.data, sources:record.sources} :
    {kind:record.kind, record:record.data, linkedSources:record.sources};
  return {
    schema:"berserker/review-packet/0.2", status:"DRAFT — user review required",
    provenance, research,
    userSupplied: Object.fromEntries(["chronology","requestedCorrection","entitlement","transaction","performance",
      "authorityClaim","circulation","decision","later","attribution","authority","supplement","recipient"].map(k => [k, String(notes[k] ?? "")])),
    workloadMinutes:workload(notes),
    boundaries:[
      "The selected record is research. User notes, estimates and supplements are unverified.",
      "A digest identifies bytes only. A reference does not establish incorporation, authorship or permission.",
      "No obligation, entitlement, fraud, loss, deadline or completed remedy is inferred.",
      "No publication, assignment or filing is authorized."
    ]
  };
}

function packet(d,id,notes,provenance){
  const ix=validateLedger(d), f=ix.findings.get(id);
  if(!f)throw Error("Unknown finding");
  const fields=["id","title","category","status","entity","asset","eventDate","publicationDate","effectiveDate","observation","inference","missing","remedy","route","lawfulCashFlow","operationalCashFlow"];
  const select=(x,keys)=>Object.fromEntries(keys.map(k=>[k,x[k]===undefined?null:x[k]]));
  return {schema:"berserker/review-packet/0.1",status:"DRAFT — user review required",ledgerProvenance:provenance,
  research:{finding:select(f,fields),sources:f.sourceIds.map(s=>select(ix.sources.get(s),["id","title","url","publication","verified","locator"]))},
  userSupplied:{chronology:String(notes.chronology||""),requestedCorrection:String(notes.requestedCorrection||"")},
  boundaries:["Research finding is not a finding about this user's account.","User-entered information is unverified.","No deadline, eligibility, liability, loss or completed remedy is determined by this packet.","No external filing or publication is authorized."]};
}
if (typeof module !== "undefined") module.exports = {validateLedger, packet, parseFile, combine, workload, reviewPacket};
