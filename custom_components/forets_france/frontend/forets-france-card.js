(() => {
const FORETS_FRANCE_CARD_VERSION = '1.1.0';
// `animations: false` stops everything that moves in one card: what the system's reduced motion setting does, for that card
// alone. Its style sheet stays on the card's shadow root whatever the card draws in it.
const PL_STILL = `
  :host, *, *::before, *::after { animation: none !important; transition: none !important; }`;
let plStillSheet = null;
const plStill = (card) => {
  const root = card.shadowRoot;
  if (!root?.adoptedStyleSheets || !!card._plStill === root.adoptedStyleSheets.includes(plStillSheet)) return;
  if (!plStillSheet) {
    plStillSheet = new CSSStyleSheet();
    plStillSheet.replaceSync(PL_STILL);
  }
  const others = root.adoptedStyleSheets.filter((sheet) => sheet !== plStillSheet);
  root.adoptedStyleSheets = card._plStill ? [...others, plStillSheet] : others;
};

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

    setConfig(config) {
      this._plStill = config?.animations === false;
      super.setConfig(config);
      plStill(this);
    }

    // For a card that only makes its shadow root on its first drawing.
    attachShadow(init) {
      const root = super.attachShadow(init);
      plStill(this);
      return root;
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

const MAIN = "access";
const TONES = { permitted: "ok", prohibited: "alert", off_season: "idle" };
const DEFAULTS = { illustration: true, animations: true, illustration_theme: "auto", zoom: true };
const link = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`;
const EXPAND = "M10,21V19H6.41L10.91,14.5L9.5,13.09L5,17.59V14H3V21H10M14.5,10.91L19,6.41V10H21V3H14V5H17.59L13.09,9.5L14.5,10.91Z";
const COLLAPSE = "M19.5,3.09L15,7.59V4H13V11H20V9H16.41L20.91,4.5L19.5,3.09M4,13V15H7.59L3.09,19.5L4.5,20.91L9,16.41V20H11V13H4Z";
// mdi:pine-tree, in the colour of the state.
const BADGE = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10,21V18H3L8,13H5L10,8H7L12,3L17,8H14L19,13H16L21,18H14V21H10Z"/></svg>`;

const STRINGS = {
  en: {"ed_title": "Title", "ed_illustration": "Show illustration", "ed_animations": "Animations", "ed_illustration_theme": "Illustration theme", "ed_zoom": "Detail button", "theme_auto": "Automatic (follows the theme)", "theme_day": "Day", "theme_night": "Night", "zoom_in": "Show the full card", "zoom_out": "Back to the compact view", "ed_entity": "Entity", "season": "Access is regulated from 1 June to 30 September.", "unpublished": "Bulletin not available yet"},
  fr: {"ed_title": "Titre", "ed_illustration": "Afficher l'illustration", "ed_animations": "Animations", "ed_illustration_theme": "Thème de l'illustration", "ed_zoom": "Bouton de détails", "theme_auto": "Automatique (suit le thème)", "theme_day": "Jour", "theme_night": "Nuit", "zoom_in": "Afficher la carte complète", "zoom_out": "Revenir à la vue compacte", "ed_entity": "Entité", "season": "L'accès est réglementé du 1er juin au 30 septembre.", "unpublished": "Bulletin pas encore disponible"},
  de: {"ed_title": "Titel", "ed_illustration": "Illustration anzeigen", "ed_animations": "Animationen", "ed_illustration_theme": "Illustrationsmotiv", "ed_zoom": "Detail-Schaltfläche", "theme_auto": "Automatisch (folgt dem Design)", "theme_day": "Tag", "theme_night": "Nacht", "zoom_in": "Vollständige Karte anzeigen", "zoom_out": "Zurück zur kompakten Ansicht", "ed_entity": "Entität", "season": "Der Zugang ist vom 1. Juni bis 30. September geregelt.", "unpublished": "Bulletin noch nicht verfügbar"},
  es: {"ed_title": "Título", "ed_illustration": "Mostrar ilustración", "ed_animations": "Animaciones", "ed_illustration_theme": "Tema de la ilustración", "ed_zoom": "Botón de detalle", "theme_auto": "Automático (sigue el tema)", "theme_day": "Día", "theme_night": "Noche", "zoom_in": "Mostrar la tarjeta completa", "zoom_out": "Volver a la vista compacta", "ed_entity": "Entidad", "season": "El acceso está regulado del 1 de junio al 30 de septiembre.", "unpublished": "Boletín aún no disponible"},
  it: {"ed_title": "Titolo", "ed_illustration": "Mostra illustrazione", "ed_animations": "Animazioni", "ed_illustration_theme": "Tema dell'illustrazione", "ed_zoom": "Pulsante dettagli", "theme_auto": "Automatico (segue il tema)", "theme_day": "Giorno", "theme_night": "Notte", "zoom_in": "Mostra la scheda completa", "zoom_out": "Torna alla vista compatta", "ed_entity": "Entità", "season": "L'accesso è regolamentato dal 1º giugno al 30 settembre.", "unpublished": "Bollettino non ancora disponibile"},
  nl: {"ed_title": "Titel", "ed_illustration": "Illustratie tonen", "ed_animations": "Animaties", "ed_illustration_theme": "Illustratiethema", "ed_zoom": "Detailknop", "theme_auto": "Automatisch (volgt het thema)", "theme_day": "Dag", "theme_night": "Nacht", "zoom_in": "Volledige kaart tonen", "zoom_out": "Terug naar compacte weergave", "ed_entity": "Entiteit", "season": "De toegang is geregeld van 1 juni tot 30 september.", "unpublished": "Bulletin nog niet beschikbaar"},
  pt: {"ed_title": "Título", "ed_illustration": "Mostrar ilustração", "ed_animations": "Animações", "ed_illustration_theme": "Tema da ilustração", "ed_zoom": "Botão de detalhes", "theme_auto": "Automático (segue o tema)", "theme_day": "Dia", "theme_night": "Noite", "zoom_in": "Mostrar cartão completo", "zoom_out": "Voltar à vista compacta", "ed_entity": "Entidade", "season": "O acesso é regulado de 1 de junho a 30 de setembro.", "unpublished": "Boletim ainda não disponível"},
  pl: {"ed_title": "Tytuł", "ed_illustration": "Pokaż ilustrację", "ed_animations": "Animacje", "ed_illustration_theme": "Motyw ilustracji", "ed_zoom": "Przycisk szczegółów", "theme_auto": "Automatyczny (zgodny z motywem)", "theme_day": "Dzień", "theme_night": "Noc", "zoom_in": "Pokaż pełną kartę", "zoom_out": "Wróć do widoku kompaktowego", "ed_entity": "Encja", "season": "Dostęp jest regulowany od 1 czerwca do 30 września.", "unpublished": "Biuletyn jeszcze niedostępny"},
  ro: {"ed_title": "Titlu", "ed_illustration": "Afișează ilustrația", "ed_animations": "Animații", "ed_illustration_theme": "Tema ilustrației", "ed_zoom": "Buton de detalii", "theme_auto": "Automat (urmează tema)", "theme_day": "Zi", "theme_night": "Noapte", "zoom_in": "Afișează cardul complet", "zoom_out": "Înapoi la vizualizarea compactă", "ed_entity": "Entitate", "season": "Accesul este reglementat între 1 iunie și 30 septembrie.", "unpublished": "Buletin indisponibil încă"},
  da: {"ed_title": "Titel", "ed_illustration": "Vis illustration", "ed_animations": "Animationer", "ed_illustration_theme": "Illustrationstema", "ed_zoom": "Detaljeknap", "theme_auto": "Automatisk (følger temaet)", "theme_day": "Dag", "theme_night": "Nat", "zoom_in": "Vis fuldt kort", "zoom_out": "Tilbage til kompakt visning", "ed_entity": "Entitet", "season": "Adgangen er reguleret fra 1. juni til 30. september.", "unpublished": "Bulletin endnu ikke tilgængelig"},
  sv: {"ed_title": "Titel", "ed_illustration": "Visa illustration", "ed_animations": "Animationer", "ed_illustration_theme": "Illustrationstema", "ed_zoom": "Detaljknapp", "theme_auto": "Automatisk (följer temat)", "theme_day": "Dag", "theme_night": "Natt", "zoom_in": "Visa fullständigt kort", "zoom_out": "Tillbaka till kompakt vy", "ed_entity": "Entitet", "season": "Tillträdet är reglerat från 1 juni till 30 september.", "unpublished": "Bulletinen är inte tillgänglig än"},
  bg: {"ed_title": "Заглавие", "ed_illustration": "Покажи илюстрация", "ed_animations": "Анимации", "ed_illustration_theme": "Тема на илюстрацията", "ed_zoom": "Бутон за подробности", "theme_auto": "Автоматично (следва темата)", "theme_day": "Ден", "theme_night": "Нощ", "zoom_in": "Покажи пълната карта", "zoom_out": "Назад към компактния изглед", "ed_entity": "Обект", "season": "Достъпът се регулира от 1 юни до 30 септември.", "unpublished": "Бюлетинът още не е наличен"},
  ru: {"ed_title": "Заголовок", "ed_illustration": "Показать иллюстрацию", "ed_animations": "Анимации", "ed_illustration_theme": "Тема иллюстрации", "ed_zoom": "Кнопка подробностей", "theme_auto": "Автоматически (следует теме)", "theme_day": "День", "theme_night": "Ночь", "zoom_in": "Показать полную карточку", "zoom_out": "Вернуться к компактному виду", "ed_entity": "Объект", "season": "Доступ регулируется с 1 июня по 30 сентября.", "unpublished": "Бюллетень ещё не опубликован"},
  uk: {"ed_title": "Заголовок", "ed_illustration": "Показати ілюстрацію", "ed_animations": "Анімації", "ed_illustration_theme": "Тема ілюстрації", "ed_zoom": "Кнопка деталей", "theme_auto": "Автоматично (за темою)", "theme_day": "День", "theme_night": "Ніч", "zoom_in": "Показати повну картку", "zoom_out": "Повернутися до компактного вигляду", "ed_entity": "Сутність", "season": "Доступ регулюється з 1 червня до 30 вересня.", "unpublished": "Бюлетень ще не опубліковано"},
  hu: {"ed_title": "Cím", "ed_illustration": "Illusztráció megjelenítése", "ed_animations": "Animációk", "ed_illustration_theme": "Illusztráció témája", "ed_zoom": "Részletek gomb", "theme_auto": "Automatikus (követi a témát)", "theme_day": "Nappal", "theme_night": "Éjszaka", "zoom_in": "Teljes kártya megjelenítése", "zoom_out": "Vissza a kompakt nézethez", "ed_entity": "Entitás", "season": "A belépés június 1. és szeptember 30. között szabályozott.", "unpublished": "A közlemény még nem elérhető"},
  sk: {"ed_title": "Názov", "ed_illustration": "Zobraziť ilustráciu", "ed_animations": "Animácie", "ed_illustration_theme": "Téma ilustrácie", "ed_zoom": "Tlačidlo podrobností", "theme_auto": "Automaticky (podľa témy)", "theme_day": "Deň", "theme_night": "Noc", "zoom_in": "Zobraziť celú kartu", "zoom_out": "Späť na kompaktné zobrazenie", "ed_entity": "Entita", "season": "Prístup je regulovaný od 1. júna do 30. septembra.", "unpublished": "Bulletin zatiaľ nie je dostupný"},
  cs: {"ed_title": "Název", "ed_illustration": "Zobrazit ilustraci", "ed_animations": "Animace", "ed_illustration_theme": "Motiv ilustrace", "ed_zoom": "Tlačítko podrobností", "theme_auto": "Automaticky (podle motivu)", "theme_day": "Den", "theme_night": "Noc", "zoom_in": "Zobrazit celou kartu", "zoom_out": "Zpět na kompaktní zobrazení", "ed_entity": "Entita", "season": "Přístup je regulován od 1. června do 30. září.", "unpublished": "Bulletin zatím není k dispozici"},
  sl: {"ed_title": "Naslov", "ed_illustration": "Prikaži ilustracijo", "ed_animations": "Animacije", "ed_illustration_theme": "Tema ilustracije", "ed_zoom": "Gumb za podrobnosti", "theme_auto": "Samodejno (sledi temi)", "theme_day": "Dan", "theme_night": "Noč", "zoom_in": "Prikaži celotno kartico", "zoom_out": "Nazaj na kompaktni pogled", "ed_entity": "Entiteta", "season": "Dostop je urejen od 1. junija do 30. septembra.", "unpublished": "Bilten še ni na voljo"},
  lv: {"ed_title": "Nosaukums", "ed_illustration": "Rādīt ilustrāciju", "ed_animations": "Animācijas", "ed_illustration_theme": "Ilustrācijas tēma", "ed_zoom": "Detalizācijas poga", "theme_auto": "Automātiski (seko tēmai)", "theme_day": "Diena", "theme_night": "Nakts", "zoom_in": "Rādīt pilnu kartīti", "zoom_out": "Atpakaļ uz kompakto skatu", "ed_entity": "Vienība", "season": "Piekļuve tiek regulēta no 1. jūnija līdz 30. septembrim.", "unpublished": "Biļetens vēl nav pieejams"},
  el: {"ed_title": "Τίτλος", "ed_illustration": "Εμφάνιση εικονογράφησης", "ed_animations": "Κινούμενα σχέδια", "ed_illustration_theme": "Θέμα εικονογράφησης", "ed_zoom": "Κουμπί λεπτομερειών", "theme_auto": "Αυτόματα (ακολουθεί το θέμα)", "theme_day": "Ημέρα", "theme_night": "Νύχτα", "zoom_in": "Εμφάνιση πλήρους κάρτας", "zoom_out": "Επιστροφή στη συμπαγή προβολή", "ed_entity": "Οντότητα", "season": "Η πρόσβαση ρυθμίζεται από 1 Ιουνίου έως 30 Σεπτεμβρίου.", "unpublished": "Το δελτίο δεν είναι ακόμη διαθέσιμο"},
  sr: {"ed_title": "Наслов", "ed_illustration": "Прикажи илустрацију", "ed_animations": "Анимације", "ed_illustration_theme": "Тема илустрације", "ed_zoom": "Дугме за детаље", "theme_auto": "Аутоматски (прати тему)", "theme_day": "Дан", "theme_night": "Ноћ", "zoom_in": "Прикажи целу картицу", "zoom_out": "Назад на сажети приказ", "ed_entity": "Ентитет", "season": "Приступ је регулисан од 1. јуна до 30. септембра.", "unpublished": "Билтен још није доступан"},
  "sr-Latn": {"ed_title": "Naslov", "ed_illustration": "Prikaži ilustraciju", "ed_animations": "Animacije", "ed_illustration_theme": "Tema ilustracije", "ed_zoom": "Dugme za detalje", "theme_auto": "Automatski (prati temu)", "theme_day": "Dan", "theme_night": "Noć", "zoom_in": "Prikaži celu karticu", "zoom_out": "Nazad na sažeti prikaz", "ed_entity": "Entitet", "season": "Pristup je regulisan od 1. juna do 30. septembra.", "unpublished": "Bilten još nije dostupan"},
};

const CSS = `
:host {
  display: block;
  --accent: #1f7a43;
  --ink: var(--primary-text-color, #1c222b);
  --muted: var(--secondary-text-color, #5a6577);
  --ok: var(--success-color, #1b8a4b);
  --amber: #c26d05;
  --red: #c9332b;
  font: 14px system-ui, -apple-system, sans-serif;
  color: var(--ink);
}
ha-card { display: block; overflow: hidden; position: relative; container: ffcard / inline-size; }
:host::before { content: ""; display: grid; grid-template-columns: minmax(0, 400px); height: 0; }
.dark { --accent: #6fd08f; --ok: #3fbf74; --amber: #f59e0b; --red: #f26b63; }
.tone-ok { --c: var(--ok); }
.tone-amber { --c: var(--amber); }
.tone-alert { --c: var(--red); }
.tone-idle { --c: #6b7280; }
.dark .tone-idle, .dark.tone-idle { --c: #9aa4b2; }

.banner { position: relative; height: 90px; overflow: hidden; display: flex; align-items: center; padding: 0 12px; gap: 10px; }
.banner .scene { position: absolute; inset: 0 0 auto auto; width: max(100%, 520px); height: 90px; display: block; pointer-events: none; }
/* On a narrow card, what stands at the left of the scene would pass under the title. */
@container ffcard (max-width: 499px) {
  .scene .wide { display: none; }
}
/* It stops above the ground bar, which keeps one plain colour. */
.banner .scrim {
  position: absolute; inset: 0 0 8px; pointer-events: none;
  background: linear-gradient(90deg, rgba(255,255,255,.95) 0%, rgba(255,255,255,.8) 38%, rgba(255,255,255,0) 62%);
}
.banner.night .scrim {
  background: linear-gradient(90deg, rgba(28,33,40,.95) 0%, rgba(28,33,40,.8) 38%, rgba(28,33,40,0) 62%);
}
.banner.plain { height: auto; padding: 12px; }
.banner.plain .scrim { display: none; }
.head { position: relative; z-index: 1; display: flex; align-items: center; gap: 10px; min-width: 0; max-width: 62%; padding-bottom: 6px; }
.banner.plain .head { max-width: 100%; padding-bottom: 0; flex: 1; }
.badge {
  width: 40px; height: 40px; border-radius: 50%; flex: none; display: grid; place-items: center;
  color: var(--c, var(--accent)); background: color-mix(in srgb, var(--c, var(--accent)) 16%, transparent);
}
.badge .icon { width: 22px; height: 22px; }
.titles { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.trow { display: flex; align-items: center; gap: 7px; min-width: 0; }
.name { font-size: 16px; font-weight: 700; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.sub { font-size: 12px; line-height: 1.3; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pill {
  display: inline-flex; align-items: center; gap: 5px; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 600;
  line-height: 16px; white-space: nowrap; flex: none;
  background: color-mix(in srgb, var(--c, var(--accent)) 18%, rgba(255,255,255,.78));
  color: color-mix(in srgb, var(--c, var(--accent)) 72%, #0d2a45);
}
.night .pill {
  background: color-mix(in srgb, var(--c, var(--accent)) 28%, rgba(8,18,38,.55));
  color: color-mix(in srgb, var(--c, var(--accent)) 45%, #ffffff);
}
.dot { width: 6px; height: 6px; border-radius: 50%; background: var(--c, var(--accent)); flex: none; }

.zoom {
  all: unset; position: absolute; z-index: 2; top: 5px; right: 5px; width: 24px; height: 24px; border-radius: 50%;
  display: grid; place-items: center; cursor: pointer; color: #33506b; background: rgba(255,255,255,.55);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px);
}
.night .zoom { color: #ffffff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
.zoom:hover { background: rgba(255,255,255,.75); }
.night .zoom:hover { background: rgba(255,255,255,.22); }
.zoom:focus-visible, button:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }

.body { padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 10px; }
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.tile {
  background: color-mix(in srgb, var(--ink) 4%, transparent);
  border: 1px solid color-mix(in srgb, var(--ink) 9%, transparent);
  border-radius: 10px; padding: 9px 10px; min-width: 0;
}
button {
  color: inherit; background: transparent; border: 1px solid color-mix(in srgb, var(--ink) 18%, transparent);
  border-radius: 10px; padding: 5px 10px; font: inherit; font-size: 12px; font-weight: 500; cursor: pointer;
}
button:hover { background: color-mix(in srgb, var(--accent) 8%, transparent); }

/* Allowed, the boat sails in. Prohibited, the chain and the sign move. */
.sail { transform-origin: 352px 74px; }
.chain { transform-origin: 450px 67px; }
.board { transform-origin: 0 -33px; }
@media (prefers-reduced-motion: no-preference) {
  .sail { animation: ff-sail 12s ease-in-out infinite; }
  .shim { animation: ff-shim 6s ease-in-out infinite; }
  .chain { animation: ff-chain 2s ease-in-out infinite; }
  .board { animation: ff-board 6s ease-in-out infinite; }
}
@keyframes ff-sail { 0%, 100% { transform: translateX(-46px) rotate(-2deg); } 45%, 80% { transform: none; } }
@keyframes ff-shim { 0%, 100% { transform: translateX(-6px); } 50% { transform: translateX(8px); } }
@keyframes ff-chain { 0%, 100% { transform: scaleY(.82); } 50% { transform: scaleY(1.16); } }
@keyframes ff-board { 0%, 60%, 100% { transform: none; } 64%, 72%, 80% { transform: rotate(-4deg); } 68%, 76%, 84% { transform: rotate(4deg); } }

@container ffcard (max-width: 340px) {
  .head { max-width: 100%; }
  .banner .scene, .banner .scrim { display: none; }
  .grid { grid-template-columns: 1fr; }
}
.day { display: flex; flex-direction: column; gap: 5px; align-items: flex-start; }
.label { font-size: 12px; color: var(--muted); }
.day strong { display: block; font-size: 13px; }
.day strong::first-letter { text-transform: uppercase; }
.status { font-size: 13px; font-weight: 700; color: var(--c); }
.note { font-size: 12px; color: var(--muted); line-height: 1.4; }
a { color: var(--accent); font-size: 12px; }
`;

// The illustrated header, 90 px, by day and by night.
// Small drawing kit of the header's scene: shapes, trees, clouds, grounds, and the night.
let seed = 1;
const srand = (value) => {
  seed = value;
};
// A colour by night: the sky, the wall and the distance (`back`) go deep blue, the objects are only dimmed.
const nightColour = (hex, back) => {
  const rgb = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const light = (rgb[0] + rgb[1] + rgb[2]) / 3;
  const sky = rgb[2] - rgb[0] > 22 && light > 172;
  const [keep, to, mix] = back || sky ? [0.3, [22, 36, 70], 0.42] : [light > 205 ? 0.62 : 0.7, [26, 36, 62], 0.13];
  return `#${rgb.map((v, i) => Math.round(v * keep * (1 - mix) + to[i] * mix).toString(16).padStart(2, "0")).join("")}`;
};
const tone = (svg, night, back) => (night ? svg.replace(/#[0-9a-f]{6}\b/gi, (hex) => nightColour(hex, back)) : svg);
const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (b - a) * (seed / 2147483647);
};
const round = (v) => +v.toFixed(1);
const shape = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d, stroke, w = 1, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const rect = (x, y, w, h, fill, rx = 0, extra = "") => `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" fill="${fill}"${rx ? ` rx="${rx}"` : ""} ${extra}/>`;
const disc = (x, y, r, fill, extra = "") => `<circle cx="${round(x)}" cy="${round(y)}" r="${round(r)}" fill="${fill}" ${extra}/>`;
const text = (x, y, size, fill, value, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="Roboto,Arial,sans-serif" font-weight="700" text-anchor="middle" ${extra}>${value}</text>`;
const place = (x, y, body, s = 1, rot = 0) => `<g transform="translate(${round(x)} ${round(y)})${s !== 1 ? ` scale(${s})` : ""}${rot ? ` rotate(${rot})` : ""}">${body}</g>`;
const times = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join("");
const blob = (x, y, r, c, k = 9) => {
  const p = Array.from({ length: k }, (_, i) => { const a = (i / k) * 6.283; const q = r * rnd(0.86, 1.08); return [x +
    Math.cos(a) * q, y + Math.sin(a) * q * 0.84]; });
  return shape(`M${p.map((a, i) => { const b = p[(i + 1) % k]; const m = [(a[0] + b[0]) / 2 + (a[0] + b[0] - 2 * x) * 0.16, (a[1] + b[1]) / 2 + (a[1] + b[1] - 2 * y) * 0.16]; return `${i ? "" : `${round(a[0])} ${round(a[1])}`}Q${round(m[0])} ${round(m[1])} ${round(b[0])} ${round(b[1])}`; }).join("")}Z`, c);
};
const leaves = (x, y, r, [d, m, l, hl]) =>
  blob(x, y + r * 0.1, r, d, 11) + blob(x - r * 0.38, y + r * 0.1, r * 0.6, m) + blob(x + r * 0.36, y - r * 0.05, r * 0.58, m) +
    blob(x - r * 0.12, y - r * 0.38, r * 0.56, l) +
  times(Math.round(r * 1.3), () => { const a = rnd(0, 6.28), q = rnd(0, 0.84) * r; const X = x + Math.cos(a) * q, Y = y +
    Math.sin(a) * q * 0.8; return shape(`M${round(X)} ${round(Y)}q1.1-1.3 2.2 0q-1.1 1.1-2.2 0`, Y < y ? hl : m); });
const cloud = (x, y, s = 1) => place(x, y, shape("M-22 6Q-27 5-25 0Q-22-5-16-3Q-13-11-4-9Q3-15 11-8Q19-9 19-2Q26-1 24 4Q22 7 17 6Z", "#ffffff") +
  shape("M-23 4.6Q-14 2-6 4Q4 1 12 3.6Q19 2 24.4 3.4Q22 7 17 6H-22Q-23.5 5.8-23 4.6Z", "#cfdbe6") + line("M-15-2Q-11-6-6-4M2-7Q7-9 11-5", "#e6eef5", 1), s);
const grass = (x0, x1, y, c = "#6fa24e", step = 3.2) => { let d = ""; for (let x = x0; x < x1; x += step) { const h = rnd(2, 4.6); d += `M${round(x)} ${y}q${round(rnd(-1, 1))} ${round(-h * 0.6)} ${round(rnd(-1.6, 1.6))} ${round(-h)}`; } return line(d, c, 0.8); };
const stars = (k = 26) => { srand(5); return times(k, () => disc(rnd(180, 515), rnd(3, 34), rnd(0.35, 0.9), "#f4efd0")); };
const moon = (x, y) => disc(x, y, 6.5, "#f3ecc8") + disc(x - 2, y - 1.5, 1.3, "#ddd3a6") + disc(x + 2, y + 2, 0.9, "#ddd3a6") + disc(x + 2.4, y - 2.4, 0.6, "#ddd3a6");
const lg = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

// The scene is never enlarged: on a card wider than 520 px, its wall and its ground go on to the left.
// It is drawn once per state and per lighting: « @ » stands for the id of the card, so that several share a page.
const drawn = new Map();
function sceneSvg(draw, { night, uid, ...state }) {
  const key = JSON.stringify([night, state]);
  if (!drawn.has(key)) {
    if (drawn.size > 40) drawn.clear();
    const { sky, back, front, ground, light, moon: at } = draw(state);
    drawn.set(
      key,
      `<svg class="scene" viewBox="0 0 520 90" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
    ${tone(`<defs>${lg("@sky", ...sky)}</defs><g id="@wall"><rect width="520" height="90" fill="url(#@sky)"/>${back}</g>`, night, true)}<g id="@ground">${tone(ground, night)}</g>
    ${[1, 2, 3].map((i) => `<use href="#@wall" x="${-519.5 * i}"/><use href="#@ground" x="${-519.5 * i}"/>`).join("")}
    ${night ? stars() + moon(...at) : ""}${tone(front, night)}${light?.(night) ?? ""}
  </svg>`,
    );
  }
  return drawn.get(key).replaceAll("@", uid);
}

// A creek of the Calanques, without its islet when a longer text stands in its place. The sign follows the access; only a permitted one is green, and only a prohibited one has the chain.
function drawCreek({ state }) {
  srand(521);
  const PINE = ["#2f6b4a", "#3f8259", "#5d9f70", "#8cc48f"];
  const pine = (x, b, s) => place(x, b, shape("M-2 0Q-1-12-5-22L-2-23Q1-14 2 0Z", "#8a5a3c") + line("M-3-16L6-27M-4-22L-12-29", "#8a5a3c", 1.5) + leaves(-11, -31, 9, PINE) + leaves(7, -31, 10, PINE) + leaves(-2, -36, 10, PINE), s);
  const closed = state === "prohibited";
  const chain = closed ? line("M424 82V64M476 82V62", "#8a5a33", 3) + `<g class="chain">` + line("M424 68Q450 80 476 66", "#d23b2e", 1.8) + line("M424 68Q450 80 476 66", "#ffffff", 1.8, 'stroke-dasharray="4 4" stroke-linecap="butt"') + "</g>" : "";
  const [colour, mark] = {
    permitted: ["#2f8f55", disc(-1, -28.6, 1.5, "#ffffff") + line("M-1-27L0-23.4L3-20M0-23.4L-3-20M-4-25L-1-26L3-24", "#ffffff", 1.3)],
    prohibited: ["#c8342c", disc(0, -24.5, 5, "#ffffff") + rect(-3.4, -25.6, 6.8, 2.2, "#c8342c")],
    off_season: ["#8a5a33", shape("M0-31L5-24.6H2.6L6-19.6H1V-18H-1V-19.6H-6L-2.6-24.6H-5Z", "#f4ead0")],
  }[state] || ["#6c7884", text(0, -20, 12, "#ffffff", "?")];
  const sign = place(450, 82, line("M0 0V-30", "#8a5a33", 2.2) + `<g class="${closed ? "board" : ""}">` + rect(-15, -33, 30, 17, colour, 1.6) + rect(-13.8, -31.8, 27.6, 14.6, "none", 1, 'stroke="#ffffff" stroke-width=".8"') + mark + "</g>");
  return {
    sky: ["#8fd0ec", "#eaf6f2"],
    back: cloud(262, 14, 0.6) + shape("M0 60L60 50L110 56L170 40L226 52L262 60V72H0Z", "#c9d6d8") + rect(0, 58, 520, 26, "#2f9fbf") + shape("M0 64H520V84H0Z", "#3fb8c4") + shape("M0 70H520V84H0Z", "#63d0cc") + `<g class="shim">${line("M214 63h14M252 66h20M300 62h12M338 67h18M290 71h16M232 73h12", "#c9f1ee", 0.9)}</g>`,
    front: shape("M392 82L384 66L392 50L386 38L398 22L412 16L424 4L446 8L460 2L484 10L520 4V82Z", "#efe6d6") + shape("M412 16L424 4L428 30L418 52L424 82H408L410 52L402 40Z", "#d3c5ae") + shape("M460 2L470 26L462 50L474 82H456L450 50L454 24L446 8Z", "#d9ccb6") + shape("M496 7L504 30L496 56L506 82H520V4Z", "#cbbca3") + line("M398 22L402 40M392 50L404 56M432 40L444 46M478 30L490 34M436 62L446 66M480 60L492 64", "#b9a88c", 0.8) +
    pine(438, 10, 0.42) + pine(480, 12, 0.5) + (state === "unknown" ? "" : `<g class="wide">${shape("M246 82L254 66L250 54L262 44L270 34L284 38L292 30L304 42L302 56L312 68L316 82Z", "#eadfcd") + shape("M284 38L292 30L304 42L302 56L312 68L316 82H296L290 62L294 50Z", "#ccbda4") + line("M262 44L268 58M254 66L264 70M282 50L286 64", "#b9a88c", 0.8) + pine(276, 37, 0.5) + pine(296, 41, 0.42)}</g>`) +
      shape("M318 82Q346 72 392 70L400 82Z", "#f4e3bd") + shape("M318 82Q346 74 392 72", "none", 'stroke="#ffffff" stroke-width="1.2" opacity=".8"') + `<g class="${state === "unknown" ? "wide" : ""}"><g class="${state === "permitted" ? "sail" : ""}">${place(352, 69, shape("M-13 0H13L9 5H-9Z", "#ffffff") + shape("M-13 0H13L12 1.6H-12Z", "#2f6f8f") + line("M0 0V-22", "#8a5a33", 1) + shape("M1-21L12-3H1Z", "#fdf7e8") + shape("M-1-18L-9-3H-1Z", "#f0e2c8"))}</g></g>` + shape("M398 82Q430 74 462 78T520 72V82Z", "#8a9a5f") + grass(400, 518, 80, "#6f8a4a", 4) + pine(508, 78, 1.06) +
    chain + sign,
    ground: rect(0, 82, 520, 8, "#b9a27c") + rect(0, 82, 520, 1, "#dcc9a5") + times(40, (i) => disc(6 + i * 13, 86 + (i % 3) - 1, 0.8, "#94805c")),
    moon: [330, 15],
  };
}

const drawScene = (state) => sceneSvg(drawCreek, state);

const esc = (v) => String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const words = (h) => STRINGS[h?.language] || STRINGS[h?.language?.split("-")[0]] || STRINGS.en;
let uidSeq = 0;

// The element just clicked stays under the pointer when a card above it folds: the page is moved by as much.
// Safari has no scroll anchoring, and Chromium's own correction is off for the time of the fold, or both would add up.
function keepInPlace(card, target, draw) {
  const at = target?.getBoundingClientRect?.().top;
  let scroller = card;
  while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY)))
    scroller = scroller.assignedSlot || scroller.parentElement || scroller.getRootNode().host;
  scroller ||= document.scrollingElement;
  const { overflowAnchor } = scroller.style;
  scroller.style.overflowAnchor = "none";
  draw();
  if (at != null && target.isConnected) scroller.scrollTop += target.getBoundingClientRect().top - at;
  requestAnimationFrame(() => {
    scroller.style.overflowAnchor = overflowAnchor;
  });
}

class Editor extends HTMLElement {
  set hass(h) {
    this._hass = h;
    this._draw();
  }

  setConfig(config) {
    this._config = config;
    this._draw();
  }

  _draw() {
    if (!this._hass || !this._config) return;
    const t = words(this._hass);
    if (!this.form) {
      this.form = document.createElement("ha-form");
      this.append(this.form);
      this.form.addEventListener("value-changed", (e) => {
        e.stopPropagation();
        this._changed(e.detail.value);
      });
    }
    this.form.computeLabel = (field) => t[`ed_${field.name}`] || field.name;
    this.form.schema = [
      { name: "entity", required: true, selector: { entity: { filter: { integration: "forets_france", domain: "sensor" } } } },
      { name: "title", selector: { text: {} } },
      { name: "illustration", selector: { boolean: {} } },
      { name: "animations", selector: { boolean: {} } },
      { name: "illustration_theme", selector: { select: { options: ["auto", "day", "night"].map((value) => ({ value, label: t[`theme_${value}`] })) } } },
      ...(this.mini ? [{ name: "zoom", selector: { boolean: {} } }] : []),
    ];
    this.form.hass = this._hass;
    this.form.data = { ...DEFAULTS, ...this._config };
  }

  // Only what differs from the defaults is written in the card's YAML.
  _changed(value) {
    const config = { ...this._config, ...value };
    for (const [key, v] of Object.entries(config)) {
      if (!(key in this._config) && (v === "" || v == null || v === DEFAULTS[key])) delete config[key];
    }
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }
}

class CardBase extends HTMLElement {
  static getConfigElement() {
    return document.createElement("forets-france-card-editor");
  }

  static getStubConfig(hass) {
    const mine = Object.values(hass?.entities || {}).find((e) => e.platform === "forets_france" && e.translation_key === MAIN);
    return { entity: mine?.entity_id || "" };
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._uid = `foret${++uidSeq}`;
    this._shown = {};
    this.open = false;
    this._onOutside = (ev) => {
      const path = ev.composedPath();
      if (!this.open || path.includes(this)) return;
      keepInPlace(this, path[0], () => {
        this.open = false;
        this._render();
      });
    };
  }

  setConfig(config) {
    this._config = { ...DEFAULTS, ...config };
    if (this._config.zoom === false) this.open = false;
    this._sig = null;
    this._render();
  }

  // A change of any other entity draws nothing.
  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    const sig = [hass?.language, Boolean(hass?.themes?.darkMode), hass?.localize, hass?.entities, ...this._watched().map((id) => hass?.states?.[id])];
    if (this._sig && sig.every((v, i) => v === this._sig[i])) return;
    this._sig = sig;
    this._render();
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    return this.mini && !this.open ? 2 : 5;
  }

  getGridOptions() {
    return this.mini && !this.open ? { columns: 6, min_columns: 6 } : { columns: 12, min_columns: 6 };
  }

  connectedCallback() {
    // Captured: the buttons of the other cards keep their clicks to themselves.
    document.addEventListener("click", this._onOutside, true);
    this._render();
  }

  // Back on the page, the card is folded again.
  disconnectedCallback() {
    document.removeEventListener("click", this._onOutside, true);
    this.open = false;
  }

  // A text of the integration: the name of an attribute, or one of its values.
  _name(entityId, path, fallback) {
    const key = this._hass.entities?.[entityId]?.translation_key;
    return (key && this._hass.localize?.(`component.forets_france.entity.sensor.${key}.${path}`)) || fallback;
  }

  // The header and the body are four parts, each written again only when it changes: the scene stays when a figure moves.
  _render() {
    if (!this._config || !this._hass) return;
    const cfg = this._config;
    const t = words(this._hass);
    const dark = Boolean(this._hass.themes?.darkMode);
    const night = cfg.illustration_theme === "auto" ? dark : cfg.illustration_theme === "night";
    const { tone, title, pill, sub, scene, body } = this._view(t);
    const label = t[this.open ? "zoom_out" : "zoom_in"];
    const zoom = this.mini && cfg.zoom ? `<button class="zoom" type="button" title="${label}" aria-label="${label}" aria-expanded="${this.open}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="${this.open ? COLLAPSE : EXPAND}"/></svg></button>` : "";
    this._fill({
      card: `tone-${tone}${dark ? " dark" : ""}`,
      look: `banner${night ? " night" : ""}${cfg.illustration ? "" : " plain"}`,
      art: cfg.illustration ? `${drawScene({ night, uid: this._uid, ...scene })}<div class="scrim"></div>` : "",
      head: `<div class="head"><div class="badge">${BADGE}</div><div class="titles"><div class="name">${esc(title)}</div><div class="trow"><span class="pill"><span class="dot"></span>${esc(pill)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ""}</div></div></div>${zoom}`,
      body: this.mini && !this.open ? "" : `<div class="body">${body()}</div>`,
    });
  }

  _fill(parts) {
    const before = this._shown;
    if (Object.keys(parts).every((k) => parts[k] === before[k])) return;
    this._shown = parts;
    let card = this.shadowRoot.querySelector("ha-card");
    if (!card) {
      const part = (name) => `<div class="part" data-part="${name}"></div>`;
      this.shadowRoot.innerHTML = `<style>.part { display: contents; }${CSS}</style><ha-card><header>${part("art")}${part("head")}</header>${part("body")}</ha-card>`;
      card = this.shadowRoot.querySelector("ha-card");
      card.addEventListener("click", (ev) => {
        if (!ev.target.closest(".zoom")) return;
        this.open = !this.open;
        this._render();
      });
    }
    const focused = this.shadowRoot.activeElement?.className;
    if (parts.card !== before.card) card.className = parts.card;
    if (parts.look !== before.look) card.querySelector("header").className = parts.look;
    for (const name of ["art", "head", "body"]) {
      if (parts[name] !== before[name]) card.querySelector(`[data-part="${name}"]`).innerHTML = parts[name];
    }
    // The button written again keeps the focus.
    if (focused === "zoom" && !this.shadowRoot.activeElement) card.querySelector(".zoom")?.focus({ preventScroll: true });
  }
}

class FullCard extends CardBase {
  // The sensor of tomorrow is the other one of the same massif.
  _tomorrow() {
    const all = this._hass?.entities || {};
    const device = all[this._config.entity]?.device_id;
    return device && Object.values(all).find((e) => e.device_id === device && e.translation_key === "access_tomorrow")?.entity_id;
  }

  _watched() {
    return [this._config.entity, this._tomorrow()];
  }

  // Unknown, in the season: the bulletin is not out. Nothing is ever taken as a permission.
  _text(entity, t) {
    if (!entity) return "—";
    return entity.state === "unknown" ? t.unpublished : this._hass.formatEntityState?.(entity) ?? entity.state;
  }

  _view(t) {
    const id = this._config.entity;
    const entity = this._hass.states?.[id];
    const next = this._hass.states?.[this._tomorrow()];
    const device = this._hass.devices?.[this._hass.entities?.[id]?.device_id];
    return {
      tone: TONES[entity?.state] || "idle",
      title: this._config.title || device?.name_by_user || device?.name || entity?.attributes.friendly_name || id || "—",
      pill: entity?.state === "unknown" ? "—" : this._text(entity, t),
      sub: entity?.state === "unknown" ? t.unpublished : "",
      scene: { state: entity?.state || "unknown" },
      body: () => this._days(t, [[id, entity], [this._tomorrow(), next]]),
    };
  }

  _days(t, days) {
    const tiles = days.filter(([, entity]) => entity).map(([id, entity]) => {
      const on = entity.attributes.valid_on;
      const date = on ? new Date(`${on}T12:00:00`).toLocaleDateString(this._hass.language, { weekday: "long", day: "numeric", month: "long" }) : "";
      return `<div class="tile day tone-${TONES[entity.state] || "idle"}"><span class="label">${esc(this._name(id, "name", entity.attributes.friendly_name))}</span><span class="status">${esc(this._text(entity, t))}</span>${date ? `<strong>${esc(date)}</strong>` : ""}</div>`;
    });
    return `<div class="grid">${tiles.join("")}</div><div class="note">${esc(t.season)}</div>${link("https://www.risque-prevention-incendie.fr/13/", "Préfecture · Bouches-du-Rhône")}`;
  }
}

class MiniCard extends FullCard {
  mini = true;

  static getConfigElement() {
    const editor = CardBase.getConfigElement();
    editor.mini = true;
    return editor;
  }
}

pickerDefine("forets-france-card-editor", Editor);
for (const [type, Card, name] of [
  ["forets-france-card", FullCard, "Forest Access France"],
  ["forets-france-mini-card", MiniCard, "Forest Access France Mini"],
]) {
  if (customElements.get(type)) continue;
  pickerDefine(type, Card);
  (window.customCards ??= []).push({
    type,
    name,
    description: "Access to a massif of Bouches-du-Rhône, today and tomorrow",
    preview: true,
    version: FORETS_FRANCE_CARD_VERSION,
    documentationURL: "https://github.com/juju35/ha-forets-france",
  });
}
})();
