(() => {
const FORETS_FRANCE_CARD_VERSION = '1.0.0';
// ── Card picker: light previews ──────────────────────────────────────────────
// Home Assistant's card picker builds a live preview of every card registered with `preview: true`, all at once and
// with no lazy loading. A preview here is drawn only once it scrolls into view: the picker calls getStubConfig() right
// before it creates the preview, which marks the next instance of that card; once connected under <hui-card-picker>,
// that instance holds Home Assistant's state (no render, no history, no animation) until it is visible. Anywhere else
// (a dashboard, the card editor) the card behaves as before. Editors and other elements are defined unchanged.
function pickerDefine(tag, Card, options) {
  const isCard = !tag.endsWith("-editor") && (typeof Card.getStubConfig === "function" || typeof Card.getConfigElement === "function");
  if (!isCard || typeof IntersectionObserver !== "function") return customElements.define(tag, Card, options);
  let marks = [];
  const lazy = class extends Card {
    static getStubConfig(...args) {
      marks.push(Date.now());
      return Card.getStubConfig ? Card.getStubConfig(...args) : {};
    }

    constructor() {
      super();
      const now = Date.now();
      marks = marks.filter((t) => now - t < 5000);
      if (marks.length) {
        marks.shift();
        this._plHold = true;
      }
    }

    set hass(hass) {
      if (this._plHold) this._plHass = hass;
      else super.hass = hass;
    }

    get hass() {
      return this._plHold ? this._plHass : super.hass;
    }

    connectedCallback() {
      if (!this._plHold) return super.connectedCallback?.();
      if (this.getRootNode()?.host?.localName !== "hui-card-picker") return this._plRelease();
      if (this._plIo) return;
      // A custom element is inline until its styles arrive: a block of a card's height keeps the cells apart, so
      // that only the previews actually on screen intersect.
      this.style.display = "block";
      this.style.minHeight = "120px";
      this._plIo = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && this._plRelease(), {
        rootMargin: "200px",
      });
      this._plIo.observe(this);
    }

    disconnectedCallback() {
      if (this._plHold) return;
      super.disconnectedCallback?.();
    }

    _plRelease() {
      this._plIo?.disconnect();
      this._plIo = null;
      this._plHold = false;
      this.style.display = "";
      this.style.minHeight = "";
      if (this._plHass !== undefined) super.hass = this._plHass;
      this._plHass = undefined;
      if (this.isConnected) super.connectedCallback?.();
    }
  };
  return customElements.define(tag, lazy, options);
}

function forest(night,alt=false){
const pine=(x,y,s,color)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-1 0v-17h3V0" fill="#624637"/><path d="M0-52l-10 23 5-2-10 14 7-2-10 13h36L8-19l7 2-10-14 5 2Z" fill="${color}"/><path d="M0-52l-10 23 5-2-10 14 7-2-10 13H0Z" fill="#fff" opacity=".14"/></g>`;
return `<svg xmlns="http://www.w3.org/2000/svg" class="scene" viewBox="0 0 420 90" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
<defs><linearGradient id="wood"><stop stop-color="${night?'#132532':'#eff8ee'}"/><stop offset="1" stop-color="${night?'#364578':'#ffce94'}"/></linearGradient></defs>
<path fill="url(#wood)" d="M0 0h420v90H0z"/>
<circle cx="341" cy="24" r="15" fill="${night?'#fff5ce':'#fffad3'}"/>
${night?'<circle cx="347" cy="19" r="13" fill="#303f6b"/><path stroke="white" d="M257 12h2m29 6h2m24-11h1m-83 16h1m147-5h1"/>':'<path stroke="white" stroke-width="3" stroke-linecap="round" d="M245 21h41m-24-5h11m88 12h30"/>'}
<path fill="${night?'#394661':'#bf9d83'}" d="M160 66l64-25 16 6 46-19 25 14 12-5 24 6 39-21 34 15v52H160Z"/>
<path fill="${night?'#244354':'#81a18e'}" d="M125 85l109-32 31 6 22-10 48 9 85-22v50Z"/>
${Array.from({length:13},(_,i)=>pine(226+i*17,65+i%4,.27+(i%3)*.12,night?'#183b43':'#4e8567')).join('')}
<path fill="${night?'#152f34':'#749759'}" d="M100 90Q280 43 420 63v27"/>
<path d="M330 59q-42 6-10 12t-35 15h59q25-13-10-17t1-10" fill="${night?'#8f9188':'#f3d09a'}"/>
${pine(398,83,1.42,night?'#0c252c':'#174e46')+pine(374,79,.9,night?'#14353b':'#276453')+pine(252,80,1.1,night?'#132d38':'#1f5946')}
${alt?pine(291,83,1.35,night?'#153b42':'#266955'):'<g stroke="#633f29" stroke-width="1.5" fill="#b67744"><path d="M278 81V33h5v48Z"/><path fill="#edb961" d="M267 38h31l6 5-6 5h-31Z"/><path d="M295 50h-29l-5 5 5 5h29Z"/><path stroke="#fff0b4" d="M270 55h19m-17-12h19"/></g>'}
<path d="M0 84h420v6H0z" fill="${night?'#0b2028':'#295848'}"/></svg>`;
}

const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
class Editor extends HTMLElement {
  set hass(h){ this.h=h;this.draw() }
  setConfig(c){ this.c=c;this.draw() }
  draw(){
    if(!this.h||!this.c)return;
    if(!this.form){
      this.form=document.createElement('ha-form');
      this.append(this.form);
      this.form.schema=[{name:'entity',selector:{entity:{domain:'sensor'}}},{name:'title',selector:{text:{}}},{name:'illustration',selector:{boolean:{}}}];
      this.form.addEventListener('value-changed',e=>this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:{...this.c,...e.detail.value}},bubbles:true,composed:true})));
    }
    this.form.hass=this.h;
    this.form.data={illustration:true,...this.c};
  }
}
class LocalCard extends HTMLElement {
  static getStubConfig(hass){
    return {entity:Object.keys(hass?.states||{}).find(id=>hass.states[id].attributes?.source==='https://www.risque-prevention-incendie.fr/13/')||'sensor.calanques'};
  }
  static getConfigElement(){return document.createElement('forets-france-card-editor')}
  getCardSize(){return this.mini&&!this.open?1:3}
  constructor(){
    super();
    this.attachShadow({mode:'open'}).innerHTML=`<style>
    :host{display:block;color:var(--primary-text-color);font:14px system-ui}
    ha-card{display:block;overflow:hidden;background:var(--ha-card-background,var(--card-background-color));container-type:inline-size}
    header{position:relative;display:flex;align-items:center;padding:0 12px;gap:10px;height:90px;background:var(--card-background-color)}
    .plain{height:60px}.scene{position:absolute;inset:0;width:100%;height:90px}
    @container (max-width:380px){
      .scene{mask-image:linear-gradient(to right,transparent 28%,#000 68%)}
      header .title{max-width:44%}
    }
    .badge{display:grid;place-items:center;position:relative;width:40px;height:40px;border-radius:50%;background:#71bba642;color:#289078;flex:none}
    .title{position:relative;max-width:49%;min-width:0}
    b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px}
    .pill{display:inline-block;margin-top:4px;padding:2px 8px;font-size:12px;border-radius:12px;background:#8192a42e}
    .bad{background:#e5715726;color:var(--error-color,#c45236)}
    .night .bad{color:#ffb1a6;background:#451d26}
    .night article a{color:#85e0d3}
    article{margin:12px;padding:12px;border-radius:10px;background:color-mix(in srgb,currentColor 5%,transparent);line-height:1.55;overflow-wrap:anywhere}
    button,a{margin-left:auto;background:transparent;color:inherit;border:0;cursor:pointer;font:inherit}
    a{display:block;color:var(--primary-color,#288672);margin-top:5px}
    .plain .title{max-width:70%}button{position:relative;font-size:20px}
    @media(prefers-reduced-motion:reduce){*{animation:none}}
    </style><ha-card></ha-card>`;
    this.card=this.shadowRoot.querySelector('ha-card');
    this.card.addEventListener('click',e=>{
      if(e.target.closest('button')){this.open=!this.open;this.render()}
    });
  }
  setConfig(c){this.c=c;this.render()}
  set hass(h){this.h=h;this.render()}
  get hass(){return this.h}
  render(){
    if(!this.h||!this.c)return;
    const entity=this.h.states[this.c.entity],a=entity?.attributes||{};
    const compact=this.mini&&!this.open,plain=compact||this.c.illustration===false;
    const dark=this.h.themes?.darkMode;
    const title=this.c.title||a.friendly_name||this.c.entity;
    const state=entity?this.h.formatEntityState(entity):'—';
    const details=esc(a.valid_on?new Date(a.valid_on+'T12:00:00').toLocaleDateString(this.h.language,{dateStyle:'full'}):'—');
    const html=`<header class="${plain?'plain':''}">${plain?'':forest(dark)}
    <div class="badge"><svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 40 40"><rect width="40" height="40" rx="10" fill="#14675c"/><path fill="#c6f4a8" d="M20 4 9 20h5L6 31h28l-8-11h5Z"/><path stroke="#ffda97" stroke-width="3" d="M20 30v6"/></svg></div><div class="title"><b>${esc(title)}</b>
    <span class="pill ${['prohibited','closed'].includes(entity?.state)?'bad':''}">${esc(state)}</span></div>
    ${this.mini?`<button aria-expanded="${!!this.open}" aria-label="${esc(title)}">${this.open?'−':'+'}</button>`:''}</header>
    ${compact?'':`<article>${details}<a href="https://www.risque-prevention-incendie.fr/13/" rel="noopener noreferrer" target="_blank">Préfecture · Bouches-du-Rhône ↗</a></article>`}`;
    if(html===this.previous&&this.dark===dark)return;
    this.dark=dark;
    this.previous=html;
    this.card.classList.toggle("night",!!dark);
    this.card.innerHTML=html;
  }
}
class Mini extends LocalCard {mini=true}
pickerDefine('forets-france-card-editor',Editor);
for(const [type,Card] of [['forets-france-card',LocalCard],['forets-france-mini-card',Mini]]){
  if(customElements.get(type))continue;
  pickerDefine(type,Card);
  (window.customCards??=[]).push({type,name:Card===Mini?'Forest Access France Mini':'Forest Access France',preview:true,version:FORETS_FRANCE_CARD_VERSION,documentationURL:'https://github.com/juju35/ha-forets-france'});
}
})();
