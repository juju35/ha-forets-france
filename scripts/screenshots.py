"""Generate mock screenshots in Chromium."""

import json
import os
from pathlib import Path

from gif import record_gif
from playwright.sync_api import sync_playwright

root = next(Path("custom_components").glob("*/manifest.json")).parent
slug = root.name.replace("_", "-")
Path("screenshots").mkdir(exist_ok=True)


def flat(node, path):
    """The translations by the key the frontend gives them."""
    for key, value in node.items():
        if isinstance(value, dict):
            yield from flat(value, f"{path}.{key}")
        else:
            yield f"{path}.{key}", value


french = json.loads((root / "translations/fr.json").read_text(encoding="utf-8"))
texts = dict(flat(french["entity"], f"component.{root.name}.entity"))
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(viewport={"width": 420, "height": 900})
    if os.getenv("BUILD_ICON"):
        for name, size in (("icon", 256), ("icon@2x", 512)):
            page.set_content(
                f"<style>body{{margin:0}}svg{{display:block;width:{size}px;height:{size}px}}</style>"
                + (root / "brand/icon.svg").read_text()
            )
            page.locator("svg").first.screenshot(path=str(root / f"brand/{name}.png"), omit_background=True)
    page.set_content('<meta charset="utf-8"><style>body{margin:0}</style><main></main>')
    # A stand-in for the card of Home Assistant, which paints its own background.
    page.evaluate(
        """customElements.define('ha-card',class extends HTMLElement{
          connectedCallback(){
            if(this.shadowRoot)return;
            this.attachShadow({mode:'open'}).innerHTML=
              '<style>:host{display:block;border-radius:14px;background:var(--card-background-color)}</style><slot></slot>';
          }
        })"""
    )
    page.clock.set_fixed_time("2027-01-04T10:00:00Z")
    page.evaluate("([domain, texts]) => Object.assign(window, { domain, texts })", [root.name, texts])
    page.add_script_tag(path=str(root / "frontend" / f"{slug}-card.js"))
    for mini in (False, True):
        for dark in (False, True):
            tag = slug + ("-mini" if mini else "") + "-card"
            page.evaluate(
                """([tag,dark])=>{
              document.body.style.cssText=dark?'background:#111821;--card-background-color:#202834;--primary-text-color:#e6ebf2;--secondary-text-color:#9aa6b5':'background:#edf1f4;--card-background-color:white;--primary-text-color:#183432';
              const el=document.createElement(tag);
              el.setConfig({entity:'sensor.demo'});
              const demo={state:'prohibited',attributes:{friendly_name:"Massif démo",valid_on:'2026-08-15'}};
              const next={state:'permitted',attributes:{valid_on:'2026-08-16'}};
              el.hass={language:'fr',themes:{darkMode:dark},
                localize:key=>window.texts[key],devices:{d:{name:'Massif démo'}},
                entities:{'sensor.demo':{entity_id:'sensor.demo',device_id:'d',translation_key:'access'},
                  'sensor.next':{entity_id:'sensor.next',device_id:'d',translation_key:'access_tomorrow'}},
                states:{'sensor.demo':demo,'sensor.next':next},
                formatEntityState:e=>window.texts[`component.${window.domain}.entity.sensor.access.state.${e.state}`]};
              document.querySelector("main").replaceChildren(el);
            }""",
                [tag, dark],
            )
            name = ("mini" if mini else "card") + ("-dark" if dark else "")
            page.locator(tag).screenshot(path=f"screenshots/{name}.png", animations="disabled")
            if mini:
                continue
            for gif, state, period in (("prohibited", "prohibited", 6000), ("allowed", "permitted", 12000)):
                page.evaluate(
                    """([tag,state])=>{
                  const el=document.querySelector(tag),demo=el.hass.states['sensor.demo'];
                  el.hass={...el.hass,states:{...el.hass.states,'sensor.demo':{...demo,state}}};
                }""",
                    [tag, state],
                )
                record_gif(page, tag, gif + ("-dark" if dark else ""), period)
    browser.close()
