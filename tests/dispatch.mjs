import assert from 'node:assert/strict';
import {exchange} from '../site/app/dispatch.js';
import {lines, chiefLines} from '../site/content/lines.js';

const before = {total:3, counts:[3], level:1, nets:0, gold:0};
const result = {win:true, losses:0, before, stats:before, hits:1};
const mission = {level:1, clip:'quick'};
const replies = new Set();
for (const clip of ['pong','data','reflex','echo','energy','quick','catch','balance','net']) {
  const [chief, eleven] = exchange({...mission,clip,rows:clip==='net'},result);
  assert.ok(lines[chief] && chiefLines.has(chief));
  assert.ok(lines[eleven] && !chiefLines.has(eleven));
  replies.add(eleven);
}
assert.equal(replies.size,9);
assert.equal(exchange(mission,{...result,losses:1})[0],'returnwin');
assert.equal(exchange(mission,{...result,stats:{...before,level:2}})[0],'lightup');
assert.equal(exchange(mission,{...result,stats:{...before,gold:1}})[0],'perfect');
assert.equal(exchange(mission,{...result,stats:{...before,level:12}})[0],'secret12');
for (const losses of [0,1,2,3]) {
  const tracks = exchange(mission,{win:false,losses,offerHelp:losses>0});
  assert.equal(tracks.length,losses<2?2:1);
  assert.ok(chiefLines.has(tracks.at(-1)));
  if (losses===1) assert.equal(tracks[0],'retry');
}
