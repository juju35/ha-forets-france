import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const FILE = "custom_components/forets_france/frontend/forets-france-card.js";
const LANGUAGES = ["bg", "cs", "da", "de", "el", "en", "es", "fr", "hu", "it", "lv", "nl", "pl", "pt", "ro", "ru", "sk", "sl", "sr", "sr-Latn", "sv", "uk"];
const code = readFileSync(FILE, "utf8");

// Enough of a page for the card: its parts keep what is written in them.
function load() {
  const registry = new Map();
  const window = {};
  let writes = 0;
  const part = () => ({
    set innerHTML(html) {
      this.html = html;
      writes++;
    },
  });
  class Element {
    attachShadow() {
      let parts = null;
      const header = {};
      const card = { addEventListener() {}, querySelector: (q) => (q === "header" ? header : parts[q.match(/"(\w+)"/)?.[1]]) };
      this.shadowRoot = {
        activeElement: null,
        querySelector: () => (parts ? card : null),
        set innerHTML(html) {
          this.html = html;
          parts = { art: part(), head: part(), body: part() };
        },
      };
      this.parts = () => parts;
      this.card = card;
      return this.shadowRoot;
    }
  }
  runInNewContext(code.replace(/\}\)\(\);\s*$/, "window.exposed = { STRINGS, CSS, drawScene };\n})();"), {
    window,
    HTMLElement: Element,
    customElements: { get: (k) => registry.get(k), define: (k, v) => registry.set(k, v) },
    document: { addEventListener() {}, removeEventListener() {} },
  });
  return { registry, window, writes: () => writes };
}

const hass = (states, extra = {}) => ({ language: "en", themes: {}, states, entities: {}, formatEntityState: (e) => e.state, ...extra });

test("both cards and their editor are registered", () => {
  const { registry, window } = load();
  assert.deepEqual([...registry.keys()], ["forets-france-card-editor", "forets-france-card", "forets-france-mini-card"]);
  assert.equal(window.customCards.length, 2);
});

test("the strings exist in the 22 languages", () => {
  const { STRINGS } = load().window.exposed;
  assert.deepEqual(Object.keys(STRINGS).sort(), [...LANGUAGES].sort());
  for (const language of LANGUAGES) assert.deepEqual(Object.keys(STRINGS[language]).sort(), Object.keys(STRINGS.en).sort(), language);
});

test("charter: 90 px header never enlarged, 40 px badge, 10 px tiles, no round halo", () => {
  const { CSS, drawScene } = load().window.exposed;
  assert.match(CSS, /\.banner \{[^}]*height: 90px/);
  assert.match(CSS, /\.banner \.scene \{[^}]*width: max\(100%, \d+px\)/);
  assert.match(CSS, /\.badge \{[^}]*width: 40px; height: 40px/);
  assert.match(code, /const BADGE = `<svg class="icon" viewBox="0 0 24 24"[^`]*fill="currentColor"/);
  assert.match(CSS, /\.tile \{[^}]*border-radius: 10px/s);
  for (const night of [false, true]) {
    for (const state of ["permitted", "prohibited", "off_season", "unknown"]) {
      const svg = drawScene({ night, uid: "t1", state });
      assert.doesNotMatch(svg, /radialGradient|undefined|NaN|@/);
      assert.doesNotMatch(drawScene({ night, uid: "t2", state }), /t1/);
    }
  }
});

test("the sign is green only for a permitted access", () => {
  const { drawScene } = load().window.exposed;
  const green = (state) => drawScene({ night: false, uid: "t", state }).includes("#2f8f55");
  assert.equal(green("permitted"), true);
  for (const state of ["prohibited", "off_season", "unknown", "unavailable"]) assert.equal(green(state), false, state);
});

const ENTITIES = {
  "sensor.a": { entity_id: "sensor.a", device_id: "d", translation_key: "access" },
  "sensor.b": { entity_id: "sensor.b", device_id: "d", translation_key: "access_tomorrow" },
};
const show = (today, tomorrow) => {
  const { registry, writes } = load();
  const el = new (registry.get("forets-france-card"))();
  el.setConfig({ entity: "sensor.a" });
  const states = {
    "sensor.a": { state: today, attributes: { friendly_name: "A", valid_on: "2026-08-15" } },
    "sensor.b": { state: tomorrow, attributes: { friendly_name: "B", valid_on: null } },
  };
  const give = () => {
    el.hass = hass({ ...states }, { entities: ENTITIES, devices: { d: { name: "<Calanques>" } } });
  };
  give();
  return { el, give, writes, ...el.parts() };
};

test("today and tomorrow are shown, escaped, and written once", () => {
  const { el, give, writes, head, body } = show("prohibited", "permitted");
  assert.match(head.html, /&lt;Calanques&gt;/);
  assert.match(el.card.className, /tone-alert/);
  assert.match(body.html, /tone-alert.*prohibited.*Saturday,? (15 August|August 15).*tone-ok.*permitted/s);
  const before = writes();
  give();
  assert.equal(writes(), before);
});

test("a bulletin that is not out is never shown as a permission", () => {
  const { el, head, body } = show("unknown", "unknown");
  assert.match(el.card.className, /tone-idle/);
  assert.match(head.html, /Bulletin not available yet/);
  assert.doesNotMatch(body.html, /tone-ok|permitted/);
});

test("without an entity, nothing is made up", () => {
  const { registry } = load();
  const el = new (registry.get("forets-france-card"))();
  el.setConfig({});
  el.hass = hass({});
  assert.doesNotMatch(el.parts().head.html + el.parts().body.html, /undefined|null|NaN/);
});
