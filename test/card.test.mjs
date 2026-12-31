import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
test('registers both previews and editor',()=>{
const types=[],window={};
runInNewContext(readFileSync('custom_components/forets_france/frontend/forets-france-card.js','utf8'),{window,customElements:{get(){},define(type){types.push(type)}},HTMLElement:class{}});
assert.equal(types.length,3);
assert.equal(window.customCards.length,2);
});
