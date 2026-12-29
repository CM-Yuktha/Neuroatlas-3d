import test from "node:test";
import assert from "node:assert/strict";
import { headerOf, parseMuse, validMapping } from "../src/eeg/csv.ts";
import { measure, taskFeatures } from "../src/eeg/features.ts";
import { analyze, assess, demoRecording, exportReview } from "../src/eeg/muse.ts";
import { CHAIN, bipolar, randomSource, simulate, wave } from "../src/eeg/signal.ts";
import { FOCUS, ROUND, byId, example, lessons, profile, recommend } from "../src/eeg/lessons.ts";
import { study } from "../src/eeg/compare.ts";

test("all teaching examples have complete simulations, valid answers and unique IDs", () => {
  assert.equal(lessons.length, 16);
  assert.equal(new Set(lessons.map(l => l.id)).size, lessons.length);
  for (const l of lessons) {
    const s = example(l);
    assert.equal(s.channels.length, 5);
    assert.ok(CHAIN.includes(l.sensor));
    assert.ok(l.options[l.answer] && l.why);
    assert.ok(l.lab >= 0 && l.lab < 64);
    for (const x of s.channels) assert.ok(x.length === 1536 && x.every(Number.isFinite));
  }
});

test("bipolar polarity reverses around T7 in the initial case", () => {
  const short = [-5,-50,-5].map(v => Float32Array.of(v));
  assert.deepEqual(bipolar(short).map(row => row[0]), [45,-45]);
  const s = example(byId("temporal"));
  const pairs = bipolar(s.channels);
  assert.ok(pairs[1][s.hz * FOCUS] > 35 && pairs[2][s.hz * FOCUS] < -35);
});

test("adaptive round changes after a miss, weights confidence and avoids repeats", () => {
  const miss = {id:"temporal", choice:0, confidence:2};
  const hit = {...miss, choice:1};
  assert.equal(recommend([miss],[miss]).skill, "montage");
  assert.notEqual(recommend([hit],[hit]).skill, "montage");
  assert.ok(profile([miss],"montage").priority > profile([{...miss,confidence:0}],"montage").priority);
  const history = [];
  for (let j=0; j<6; j++) {
    const round = [];
    for (let i=0; i<ROUND; i++) {
      const l = recommend(history,round);
      const trial = {id:l.id, choice:i%3, confidence:2};
      round.push(trial);
      history.push(trial);
    }
    assert.equal(new Set(round.map(a=>a.id)).size, ROUND);
  }
  assert.equal(new Set(history.map(a=>a.id)).size, 16);
});

const header = "lsl_timestamp,0,1,2,3";
const csv = (n=512, rate=256) => [header,...Array.from({length:n},(_,i)=>`${100+i/rate},1,2,3,4`)].join("\n");
const map = headerOf(header).mapping;

test("numeric headers, microvolt labels, reordered semicolon fields, milliseconds and mV", () => {
  assert.deepEqual(map.channels, [1,2,3,4]);
  assert.equal(parseMuse(csv(), map).hz, 256);
  const text = ["\ufefftime_ms;\"RAW_AF8\";TP10;AF7;TP9",
    ...Array.from({length:512},(_,i)=>`${60000+i*1000/256};.003;.004;.002;.001`)].join("\r\n");
  const mapping = headerOf(text).mapping;
  assert.deepEqual(mapping.channels, [4,3,1,2]);
  const s = parseMuse(text,{...mapping,unit:"mV"});
  assert.equal(s.time[0], 0);
  assert.equal(s.hz, 256);
  assert.deepEqual(s.channels.map(ch=>ch[0]), [1,2,3,4]);
  assert.deepEqual(headerOf("time,TP9 (µV),AF7,AF8,TP10").mapping, map);
});

test("rejects bad columns, malformed data, nonmonotone time, summaries and too-short recordings", () => {
  assert.throws(()=>headerOf("ts,alpha,beta"), /four raw/);
  assert.ok(!validMapping({...map,channels:[1,1,2,3]},5));
  assert.throws(()=>parseMuse(csv(511),map), /512/);
  assert.throws(()=>parseMuse(csv(512,128),map), /256 Hz/);
  assert.throws(()=>parseMuse(csv().replace("\n100,", "\n101,"),map), /increasing/);
  assert.throws(()=>parseMuse(csv().replace(",1,2,3,4", ",1,,3,4"),map), /AF7/);
  assert.throws(()=>parseMuse(csv().replace(",1,2,3,4", ",1,NaN,3,4"),map), /AF7/);
  assert.throws(()=>parseMuse(csv().replace(",1,2,3,4", ",1,2,4"),map), /structure/);
});

test("Hann power normalization, DC removal and both mains frequencies", () => {
  const tone = hz => measure(Float32Array.from({length:512},(_,i)=>100 + 10*wave(hz,i/256)),256);
  assert.ok(Math.abs(tone(3).slow - Math.sqrt(50)) < .0001);
  assert.ok(Math.abs(tone(10).alpha - 50) < .0001);
  assert.ok(Math.abs(tone(32).fast - Math.sqrt(50)) < .0001);
  assert.ok(tone(10).line < .0001);
  for (const hz of [50,60]) {
    assert.equal(tone(hz).fault, `${hz} Hz interference`);
    assert.ok(tone(hz).line > .999);
  }
});

test("timing discontinuities and short tails hold the entire update", () => {
  const s = simulate(5,4,t=>wave(12,t));
  s.time = s.time.map((t,i)=>t+(i>=512?.2:0));
  const {frames} = analyze(s);
  assert.deepEqual(frames.map(f=>f.fault),["Timing gap or jitter","Timing gap or jitter","Incomplete block"]);
  const qc = assess(frames,true);
  assert.equal(qc.coverage,0);
  assert.ok(qc.decisions.every(d=>d.share===null && d.held));
});

const demo = demoRecording();
test("demo detects programmed faults and never displays alpha during a hold", () => {
  const {decisions, coverage} = assess(demo.frames,true);
  assert.equal(coverage,59.375);
  for (const [i,reason] of [[4,"Possible eye activity"],[8,"Possible muscle activity"],
    [12,"50 Hz interference"],[16,"Possible clipping"],[20,"Flat signal"],[23,"Mixed activity"]]) {
    assert.equal(decisions[i].reason,reason);
  }
  for (const d of decisions) {
    if (d.held) assert.equal(d.share,null);
    else assert.ok(Number.isFinite(d.share) && d.share>=0 && d.share<=100);
  }
  assert.ok(demo.frames.every(f => !f.match));
});

test("manual reviews add holds, never override sensor faults and exclude uncertain or technical frames from training", () => {
  const notes = {0:"Usable",1:"Usable",2:"Usable",3:"Uncertain",4:"Eye movement",5:"Eye movement",12:"Usable"};
  const small = assess(demo.frames,true,notes);
  assert.equal(small.model.predict,undefined);
  assert.equal(small.model.good,3);
  assert.equal(small.model.bad,2);
  assert.equal(small.decisions[12].reason,"50 Hz interference");
  assert.equal(small.decisions[3].share,null);
  const trained = assess(demo.frames,true,{...notes,8:"Muscle activity"});
  assert.ok(trained.model.predict);
  assert.equal(trained.decisions[4].learned,undefined);
  assert.ok(trained.decisions[14].learned > .7 && trained.decisions[6].learned < .3);
  assert.equal(assess(demo.frames,false,notes).decisions[3].share,null);
  assert.equal(assess(demo.frames,true).model.good,0);
});

test("public model scoring is scale invariant; technical faults preempt it", () => {
  const rng = randomSource(852);
  let last = 0;
  // Deterministic input for numerical regression only, no actual movement.
  const s = simulate(2,4,()=>last=.94*last+10*(rng()-.5));
  const f = analyze(s).frames[0];
  assert.equal(study.subjects,27);
  assert.equal(study.confusion.flat().reduce((s,v)=>s+v,0),study.windows);
  assert.equal(taskFeatures(s.channels, f.sensors).length,15);
  assert.ok(Math.abs(f.match.scores.reduce((a,b)=>a+b,0)-1) < 1e-8);
  assert.ok(Math.abs(f.match.scores[3]-.89870001)<1e-6);
  assert.equal(assess([f],false).decisions[0].held,false);
  assert.equal(assess([f],true).decisions[0].reason,"Task match: Head movement");
  const doubled = analyze({...s, channels:s.channels.map(a=>a.map(v=>2*v))}).frames[0];
  assert.deepEqual(doubled.match, f.match);
  s.channels[0].fill(0);
  assert.equal(analyze(s).frames[0].match,undefined);
});

test("review CSV has aligned columns, relative time and no alpha on held rows", () => {
  const notes = {0:"Uncertain"};
  const {decisions} = assess(demo.frames,true,notes);
  const text = exportReview(demo,decisions,notes,"adaptive");
  const [columns,...rows] = text.split("\r\n").map(row=>row.split(","));
  assert.equal(rows.length,32);
  assert.ok(rows.every(row=>row.length===columns.length));
  assert.equal(rows[0][columns.indexOf("start_s")],"0.0000");
  assert.equal(rows[0][columns.indexOf("alpha_percent")],"");
  assert.equal(rows[0][columns.indexOf("review")],"Uncertain");
  assert.ok(!/filename|timestamp|raw|participant/i.test(text));
});
