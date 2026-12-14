"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {build} = require("./build");
const {parseFile, combine, workload, reviewPacket} = require("./engine");
const json = (data, name="test.json") => parseFile(name,JSON.stringify(data),null);
const evidence = {
  schema:"kusanagi/evidence/0.1", id:"E1", sources:[{id:"S1",url:"https://example.org"}],
  observations:{item:{sourceIds:["S1"]}}, missing:["receipt"], measuredOutcomes:{received:null},
  extends:["F1","evidence/prior.md"]
};
test("single-file browser build matches source",() => {
  assert.equal(readFileSync(__dirname + "/index.html","utf8"),build());
});
test("evidence and private additions stay separate",() => {
  const w = combine([], [json(evidence),json(evidence,"second.json")]);
  const [a,b] = w.records;
  assert.notEqual(a.key,b.key);
  const p = reviewPacket(w,a,{decision:"as of T",later:"correction at T+1",supplement:"interpretation"});
  assert.deepEqual(p.research.record,evidence);
  assert.equal(p.userSupplied.decision,"as of T");
  assert.equal(p.userSupplied.later,"correction at T+1");
  assert.equal(reviewPacket(w,b).userSupplied.supplement,"");
  assert.throws(()=>json({...evidence,observations:{item:{sourceIds:["S2"]}}}));
  assert.throws(()=>json({...evidence,sources:[...evidence.sources,...evidence.sources]}));
});
test("spot keeps policy, missing observations, zero and publication dates",() => {
  const d = {schema:"kusanagi/spot/0.1",reviewed:"2026-12-11",
    market:[{id:"A",label:"A",value:null,source:null},{id:"B",label:"B",observed:"T",published:"T+1",value:0}],
    policy:{allocation:{originations:null}}};
  const w = combine([], [json(d)]);
  assert.equal(w.records.length,3);
  assert.deepEqual(w.records.map(r=>reviewPacket(w,r).research.record),[...d.market,d.policy]);
  assert.equal(reviewPacket(w,w.records[0]).provenance.reviewed,d.reviewed);
  assert.throws(()=>json({...d,market:[d.market[0],d.market[0]]}));
});
test("bridge needs no invented ID",() => {
  const d={schema:"kusanagi/slm-bridge/0.1",entity:"Trust",security:"A",cusip:null,
    comparisons:[],unresolved:[],source_lineage:{prior:{accession:"old"},current:{accession:"new"}}};
  const w=combine([], [json(d)]);
  assert.deepEqual(reviewPacket(w,w.records[0]).research.record,d);
  assert.throws(()=>json({...d,source_lineage:{}}));
});
test("checks work in either order, with missing, unavailable and conflicting data",() => {
  const digest = "a".repeat(64);
  const side = parseFile("checks.sha256",digest+"  evidence/item.md\n",null);
  const memo = parseFile("item.md","# Hello\n<script>ignored</script>",digest);
  const w = combine([], [side]);
  assert.equal(w.checks[0].status,"missing file");
  assert.equal(combine(w.files,[memo]).checks[0].status,"matched");
  assert.equal(combine([],[{...memo,sha256:null},side]).checks[0].status,"hash unavailable");
  assert.throws(()=>combine(w.files,[{...memo,sha256:"b".repeat(64)}]));
  assert.equal(w.files.size,1);
  assert.equal(combine([], [memo,memo]).records.length,1);
  assert.throws(()=>combine([], [memo,{...memo,raw:"conflict"}]));
  assert.throws(()=>parseFile("x.sha256",digest+"  ../item.md",null));
});
test("invalid import never turns into generic evidence",() => {
  assert.throws(()=>json({schema:"kusanagi/unknown"}));
  assert.throws(()=>parseFile("invalid.json","{",null));
  assert.throws(()=>json({...evidence,amount:1e20}));
  assert.throws(()=>json({schema:"kusanagi/0.1",sources:[],findings:[],tables:[{id:"T",source:"missing",rows:[]}]}));
});
test("time can be unknown or negative and reassignment is explicit",() => {
  const n = {baseline:45,assisted:30,review:5};
  assert.equal(workload(n).saved,10);
  assert.equal(workload(n).retained,null);
  assert.equal(workload({...n,reassigned:"0"}).retained,10);
  assert.equal(workload({...n,reassigned:20}).retained,-10);
  assert.equal(workload({...n,review:""}).saved,null);
  for (const review of [-1,"2.5","1e3",false]) assert.throws(()=>workload({...n,review}));
});
test("setting labels stay separate from research findings", () => {
  const f = json({schema:"berserker/settings/0.1",settings:["Space A","Space B"]});
  const w = combine([], [f]);
  assert.equal(w.records.length,2);
  const review = reviewPacket(w,w.records[0],{authorityClaim:"unverified"});
  assert.equal(review.research.kind,"Setting");
  assert.equal(review.research.finding,undefined);
  assert.equal(reviewPacket(w,w.records[1]).userSupplied.authorityClaim,"");
});
