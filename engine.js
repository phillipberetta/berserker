function validateLedger(d) {
  if(!d||d.schema!=="kusanagi/0.1"||!Array.isArray(d.sources)||!Array.isArray(d.findings))throw Error("Expected KUSANAGI 0.1 ledger");
  const index=(xs)=>{const m=new Map();for(const x of xs){if(!x||typeof x.id!=="string"||!x.id||m.has(x.id))throw Error("Missing or duplicate record ID");m.set(x.id,x)}return m};
  const sources=index(d.sources), findings=index(d.findings);
  for(const f of findings.values()){
    if(typeof f.title!=="string"||!Array.isArray(f.sourceIds)||!f.sourceIds.length||f.sourceIds.some(id=>!sources.has(id)))throw Error("Missing finding title or linked source: "+f.id);
  }
  return {sources,findings};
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
if(typeof module!=="undefined")module.exports={validateLedger,packet};
