// Optional local replay check against both approved folders. No raw output.
import {readFileSync, readdirSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
import {headerOf, parseMuse} from "../src/eeg/csv.ts";
import {analyze, assess} from "../src/eeg/muse.ts";

const root = process.argv[2];
if (!root) throw new Error("Pass the path to the videos_of_muse directory.");
for (const [key,path] of [["main",root],["nested",join(root,"Path")]]) {
  const counts = {files:0, blocks:0, eligible:0, fixed:0, personalized:0};
  const files = readdirSync(path).filter(f=>/^P\d\d_ses(calm|disturbed)_eeg\.csv$/.test(f));
  for (const name of files) {
    const text = readFileSync(join(path,name),"utf8");
    const {headers,mapping} = headerOf(text);
    assert.deepEqual(headers,["lsl_timestamp","0","1","2","3"]);
    const {frames} = analyze(parseMuse(text,mapping));
    const fixed = assess(frames,false);
    const personalized = assess(frames,true);
    counts.files++;
    counts.blocks += frames.length;
    counts.eligible += frames.filter(f=>!!f.match).length;
    counts.fixed += fixed.decisions.filter(d=>!d.held).length;
    counts.personalized += personalized.decisions.filter(d=>!d.held).length;
    personalized.decisions.forEach((d,i)=>{
      assert.ok(d.held || !fixed.decisions[i].held);
      assert.ok(d.held ? d.share===null : Number.isFinite(d.share) && d.share>=0 && d.share<=100);
    });
  }
  assert.ok(counts.files);
  console.log(key, counts);
}
