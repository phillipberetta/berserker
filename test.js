const assert=require("node:assert/strict");const {validateLedger,packet}=require("./engine.js");const d={
  "schema": "kusanagi/0.1",
  "sources": [
    {
      "id": "DEMO-S",
      "title": "Fictional example only",
      "url": null,
      "publication": null,
      "verified": null,
      "locator": "Synthetic test"
    }
  ],
  "findings": [
    {
      "id": "DEMO-F",
      "title": "Example: transfer completed; reconciliation unresolved",
      "sourceIds": [
        "DEMO-S"
      ],
      "status": "Synthetic demonstration",
      "observation": "A fictional servicer reports a completed transfer.",
      "inference": "Whether an existing correction request was performed remains unresolved.",
      "missing": "Before/after account records and correction confirmation",
      "remedy": "Compare records; request reconciliation if a mismatch is documented.",
      "route": null,
      "lawfulCashFlow": null,
      "operationalCashFlow": null
    }
  ]
};const before=JSON.stringify(d);assert.equal(validateLedger(d).findings.size,1);const p=packet(d,"DEMO-F",{chronology:"private",requestedCorrection:"review"},{sha256:null});assert.equal(p.research.finding.lawfulCashFlow,null);assert.equal(p.userSupplied.chronology,"private");assert.equal(p.research.finding.observation,d.findings[0].observation);assert.throws(()=>validateLedger({...d,sources:[]}));assert.throws(()=>validateLedger({...d,sources:[d.sources[0],d.sources[0]]}));assert.throws(()=>packet(d,"bad",{},{}));assert.equal(JSON.stringify(d),before);if(process.argv[2]){const live=JSON.parse(require("node:fs").readFileSync(process.argv[2],"utf8"));assert.equal(validateLedger(live).findings.size,live.findings.length)}console.log("PASS: eight assertions; optional KUSANAGI ledger import.");
