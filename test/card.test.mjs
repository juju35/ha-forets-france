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

test('charter, same content, redraw and scroll', () => {
  let writes = 0;
  const registry = new Map();
  class Element {
    attachShadow() {
      const card = {
        scrollTop: 16, classList: { toggle() {} },
        addEventListener() {},
        set innerHTML(html) { this.html = html; writes++; },
      };
      this.shadowRoot = { querySelector: () => card };
      return this.shadowRoot;
    }
  }
  runInNewContext(readFileSync('custom_components/forets_france/frontend/forets-france-card.js','utf8'), {
    window: {}, HTMLElement: Element,
    customElements: { get: key => registry.get(key), define: (k,v) => registry.set(k,v) },
  });
  const Card = registry.get('forets-france-card');
  const el = new Card();
  el.setConfig({entity:'sensor.demo'});
  const render = name => {
    el.hass = { language:'fr', themes:{}, formatEntityState:()=> 'Test',
      states:{'sensor.demo':{attributes:{friendly_name:name}}} };
  };
  render('Demo');
  const card = el.card;
  assert.match(el.shadowRoot.innerHTML, /height:90px/);
  assert.match(el.shadowRoot.innerHTML, /border-radius:10px/);
  assert.match(el.shadowRoot.innerHTML, /width:40px;height:40px/);
  render('Demo');
  assert.equal(writes, 1);
  render('<Demo>');
  assert.equal(writes, 2);
  assert.match(card.html, /&lt;Demo&gt;/);
  assert.equal(el.card, card);
  assert.equal(el.card.scrollTop, 16);
});
