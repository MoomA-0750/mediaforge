// 日本語・英語の切り替え。辞書は static/i18n/{en,ja}.json。
// 設定（自動・日本語・English）は端末の localStorage に覚える。「自動」は navigator.languages に従う。
const I18N = (() => {
  const SUPPORTED = ['en', 'ja'];
  const STORAGE_KEY = 'mf-lang';
  const dicts = { en: {}, ja: {} };

  function setting() {
    let s = null;
    try { s = localStorage.getItem(STORAGE_KEY); } catch (e) { /* 保存領域が使えないブラウザは自動 */ }
    return SUPPORTED.includes(s) ? s : 'auto';
  }
  function browserTags() {
    return navigator.languages?.length ? navigator.languages : [navigator.language || 'en'];
  }
  // 日本語なら日本語、それ以外（見分けられないときも）は英語
  function lang() {
    const s = setting();
    if (s !== 'auto') return s;
    return /^ja\b/i.test(browserTags()[0] || '') ? 'ja' : 'en';
  }
  // 日付・数の地域の書式。ブラウザに同じ言語の地域指定があれば使う
  function locale() {
    const l = lang();
    return browserTags().find(tag => tag === l || tag.startsWith(l + '-')) || l;
  }

  function lookup(key) {
    return dicts[lang()][key] ?? dicts.en[key];
  }
  function t(key, params = {}) {
    let entry = lookup(key);
    if (entry === undefined) return key;
    if (typeof entry === 'object') {
      const rule = new Intl.PluralRules(lang()).select(params.count);
      entry = entry[rule] ?? entry.other;
    }
    return entry.replace(/\{(\w+)\}/g, (m, name) => {
      if (!(name in params)) return m;
      const v = params[name];
      return name === 'count' ? Number(v).toLocaleString(locale()) : String(v);
    });
  }
  const has = key => lookup(key) !== undefined;

  const ATTRS = [
    ['data-i18n', (el, v) => { el.textContent = v; }],
    ['data-i18n-placeholder', (el, v) => { el.placeholder = v; }],
    ['data-i18n-title', (el, v) => { el.title = v; el.setAttribute('aria-label', v); }],
    ['data-i18n-alt', (el, v) => { el.alt = v; }],
  ];
  // 辞書に無い鍵は触らない（HTML に書いた英語が残る）
  function apply(root = document) {
    document.documentElement.lang = lang();
    for (const [attr, set] of ATTRS) {
      root.querySelectorAll(`[${attr}]`).forEach(el => {
        const key = el.getAttribute(attr);
        if (!has(key)) return;
        const params = el.dataset.i18nTool ? { tool: el.dataset.i18nTool } : {};
        set(el, t(key, params));
      });
    }
  }

  function set(value) {
    if (SUPPORTED.includes(value)) localStorage.setItem(STORAGE_KEY, value);
    else localStorage.removeItem(STORAGE_KEY);
  }

  async function load(name) {
    try {
      const r = await fetch(`/static/i18n/${name}.json`, { cache: 'no-cache', signal: AbortSignal.timeout(5000) });
      if (r.ok) dicts[name] = await r.json();
    } catch (e) { console.warn('i18n: failed to load', name, e); }
  }

  const domReady = new Promise(resolve => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', resolve, { once: true });
    else resolve();
  });
  // 訳す前の英語が一瞬見えないように、辞書が入るまで隠す（読めなくても 2 秒で出す）
  const root = document.documentElement;
  root.classList.add('i18n-pending');
  const reveal = () => root.classList.remove('i18n-pending');
  setTimeout(reveal, 2000);
  // 訳の適用に失敗しても ready は解決させる（画面の初期化がこの後に続く）
  const ready = Promise.all([...SUPPORTED.map(load), domReady])
    .then(() => apply())
    .catch(e => console.error('i18n:', e))
    .finally(reveal);

  return { ready, t, has, apply, set, setting, lang, locale };
})();
const t = I18N.t;
