import assert from 'node:assert/strict';
import {groups, rotation} from '../site/app/rotation.js';
import {lines, chiefLines} from '../site/content/lines.js';

const memory = new Map();
const storage = () => ({
  getItem: key => memory.get(key),
  setItem: (key, value) => memory.set(key, value),
  removeItem: key => memory.delete(key)
});
const reload = (slot = 0) => rotation(slot, storage);
assert.equal(groups.back.length, 20);
assert.equal(groups.resume.length, 8);
assert.equal(groups.hello.length, 5);
for (const [id, pool] of Object.entries(groups)) {
  for (const clip of pool) {
    assert.ok(lines[clip], clip);
    if (id !== 'back') assert.equal(chiefLines.has(clip), chiefLines.has(id), clip);
    if (id === 'hello') assert.ok(chiefLines.has(clip.replace('hello','chief')));
  }
  let previous;
  for (let round = 0; round < 4; round++) {
    const seen = new Set();
    for (let i = 0; i < pool.length; i++) {
      const current = reload().pick(id);
      if (!round && !i) {
        if (id === 'hello') assert.equal(current, 'hello');
        if (id === 'back' || id === 'resume') assert.notEqual(current, id);
      }
      assert.notEqual(current, previous);
      previous = current;
      seen.add(current);
    }
    assert.deepEqual(seen, new Set(pool));
  }
}
assert.equal(reload(1).pick('hello'), 'hello');
assert.equal(reload().pick('outro'), 'outro');
reload().clear();
assert.equal(reload().pick('hello'), 'hello');
assert.notEqual(reload(1).pick('hello'), 'hello');
const blocked = rotation(2, () => { throw Error('unavailable'); });
assert.equal(new Set(groups.back.map(() => blocked.pick('back'))).size, 20);
console.log('Rotation, reload, profile isolation, reset and fallback passed.');
