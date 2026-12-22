/* ─────────────────────────────────────────
   Site en plusieurs langues (FR / EN / ES / NL)

   Les pages françaises (à la racine) sont la source. Ce script fabrique
   les versions traduites dans /en/, /es/ et /nl/ à partir des fichiers
   de traduction i18n/en.json, i18n/es.json, i18n/nl.json
   (« texte français » → « traduction »).

   Utilisation, après chaque modification d'une page française :
     node i18n/build.js
   Le script ajoute aussi les nouveaux textes français dans les fichiers
   de traduction (avec une traduction vide "") et les liste : il suffit
   de les traduire puis de relancer. Tant qu'un texte n'est pas traduit,
   il reste en français sur la page traduite.

   i18n/keep.json : textes identiques dans toutes les langues
   (noms propres, adresses…) — ils ne sont pas signalés comme manquants.

   Le script met aussi à jour, dans les pages françaises, le sélecteur de
   langue (entre <!--lang-switch--> et <!--/lang-switch-->) et les balises
   hreflang (entre <!--hreflang--> et <!--/hreflang-->).
   Ne jamais modifier à la main les dossiers en/, es/, nl/ : ils sont
   écrasés à chaque lancement.
   ───────────────────────────────────────── */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://www.lesjardinsdeloustal.com';
const LANGS = {
  fr: { name: 'Français', og: 'fr_FR' },
  en: { name: 'English', og: 'en_GB' },
  es: { name: 'Español', og: 'es_ES' },
  nl: { name: 'Nederlands', og: 'nl_NL' },
};
const TARGETS = ['en', 'es', 'nl'];
const EXCLUDED = ['livret.html']; // livret d'accueil : déjà traduit à part

const PAGES = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && !EXCLUDED.includes(f)).sort();
const PAGE_SET = new Set(PAGES);

const INLINE = new Set(['em', 'strong', 'b', 'i', 'br', 'small', 'sup', 'sub', 'u']);
const TRANSLATED_ATTRS = ['alt', 'title', 'aria-label', 'placeholder', 'data-caption'];
const META_TRANSLATED = /^(description|og:title|og:description|twitter:title|twitter:description)$/;
const URL_ATTRS = ['href', 'src', 'poster', 'data-src'];

const readJSON = (f, def) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')) : def);
const keep = new Set(readJSON(path.join(__dirname, 'keep.json'), []));

const norm = (s) => s.replace(/\s+/g, ' ').trim();
// Texte à traduire ? (contient des lettres, n'est pas un nombre/prix/téléphone/email/lien)
function isTranslatable(s) {
  if (!/\p{L}{2,}/u.test(s.replace(/<[^>]+>/g, ''))) return false;
  if (/^[\w.+-]+@[\w.-]+$/.test(s) || /^https?:\/\//.test(s)) return false;
  return !keep.has(s);
}

/* ── Découpage HTML ───────────────────────── */
const TOKEN_RE = /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<\/?[a-zA-Z][^>]*>|[^<]+|</g;
const tagName = (t) => (t.match(/^<\/?([a-zA-Z0-9-]+)/) || [])[1]?.toLowerCase();

// Applique fn(texteNormalisé) → traduction|null à chaque « morceau de texte » (texte + balises de mise en forme)
function mapTextRuns(html, fn) {
  const tokens = html.match(TOKEN_RE) || [];
  let out = '';
  let run = [];
  const flush = () => {
    if (!run.length) return;
    const raw = run.join('');
    run = [];
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.slice(lead.length).match(/\s*$/)[0];
    const core = raw.slice(lead.length, raw.length - trail.length);
    const tr = core ? fn(norm(core)) : null;
    out += tr != null ? lead + tr + trail : raw;
  };
  for (const t of tokens) {
    const isTag = t[0] === '<' && t.length > 1 && !t.startsWith('<!--') && !/^<(script|style)\b/i.test(t);
    if (!t.startsWith('<') || t === '<' || (isTag && INLINE.has(tagName(t)))) { run.push(t); continue; }
    flush();
    out += t;
  }
  flush();
  return out;
}

// Applique fnTag(balise) à chaque balise d'ouverture, fnScript(contenu, balise) à chaque <script>
function mapTags(html, fnTag, fnScript) {
  return html.replace(TOKEN_RE, (t) => {
    if (/^<script\b/i.test(t)) {
      const m = t.match(/^(<script\b[^>]*>)([\s\S]*?)(<\/script>)$/i);
      return fnTag(m[1]) + fnScript(m[2], m[1]) + m[3];
    }
    if (t.startsWith('<!--') || /^<style\b/i.test(t) || !/^<[a-zA-Z]/.test(t)) return t;
    return fnTag(t);
  });
}
const getAttr = (tag, name) => {
  const m = tag.match(new RegExp('\\s' + name + '="([^"]*)"', 'i'));
  return m ? m[1] : null;
};
const setAttr = (tag, name, fn) =>
  tag.replace(new RegExp('(\\s' + name + '=")([^"]*)(")', 'gi'), (_, a, v, c) => a + fn(v) + c);

// Chaînes JS '…' "…" `…` (pour les scripts dans les pages)
const JS_STR_RE = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
function mapJsStrings(code, fn) {
  return code.replace(JS_STR_RE, (m, a, b, c, offset) => {
    // Ne pas traduire les noms d'événements des statistiques
    if (/(track|ljdoTrack)\(\s*$/.test(code.slice(Math.max(0, offset - 30), offset))) return m;
    if (/^\s*\/\//.test(code.slice(code.lastIndexOf('\n', offset) + 1, offset))) return m; // commentaire
    const val = a ?? b ?? c;
    const q = m[0];
    const tr = fn(val);
    return tr != null ? q + tr + q : m;
  });
}
const looksLikeText = (s) => /\p{L}{2,}/u.test(s) && (/[À-ÿœŒ]/.test(s) || /^[A-ZÀ-Ý][\p{L}']*( [\p{L}'<>\/]+)+$/u.test(s));

/* ── Collecte des textes français ─────────── */
function collect(html) {
  const found = [];
  const add = (s) => { s = norm(s); if (s && isTranslatable(s) && !found.includes(s)) found.push(s); };
  mapTextRuns(html.replace(/<!--lang-switch-->[\s\S]*?<!--\/lang-switch-->/g, ''), (s) => { add(s); return null; });
  mapTags(html, (tag) => {
    TRANSLATED_ATTRS.forEach((a) => { const v = getAttr(tag, a); if (v) add(v); });
    if (/^<meta\b/i.test(tag) && META_TRANSLATED.test(getAttr(tag, 'name') || getAttr(tag, 'property') || '')) add(getAttr(tag, 'content') || '');
    return tag;
  }, (code, open) => {
    if (/ld\+json/.test(open)) { JSON.stringify(JSON.parse(code), (k, v) => { if (typeof v === 'string' && /^(name|description)$/.test(k)) add(v); return v; }); }
    else if (!/\ssrc=/.test(open)) mapJsStrings(code, (s) => { if (looksLikeText(s)) add(s); return null; });
    return code;
  });
  return found;
}

/* ── Sélecteur de langue et hreflang ──────── */
const urlFor = (lang, page) => (lang === 'fr' ? '/' : '/' + lang + '/') + (page === 'index.html' ? '' : page);
function langSwitch(lang, page) {
  const items = Object.keys(LANGS).map((l) =>
    `<a href="${urlFor(l, page)}" hreflang="${l}" lang="${l}"${l === lang ? ' class="is-current" aria-current="true"' : ''}><b>${l.toUpperCase()}</b> ${LANGS[l].name}</a>`).join('');
  return `<!--lang-switch--><details class="lang-switch"><summary aria-label="Langue / Language">${lang.toUpperCase()}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="10"><path d="M6 9l6 6 6-6"/></svg></summary><div class="lang-menu">${items}</div></details><!--/lang-switch-->`;
}
function hreflang(page) {
  const links = Object.keys(LANGS).map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE}${urlFor(l, page)}" />`);
  links.push(`<link rel="alternate" hreflang="x-default" href="${SITE}${urlFor('fr', page)}" />`);
  return '<!--hreflang-->\n  ' + links.join('\n  ') + '\n  <!--/hreflang-->';
}
function addMarkers(html, lang, page) {
  if (html.includes('<!--lang-switch-->')) html = html.replace(/<!--lang-switch-->[\s\S]*?<!--\/lang-switch-->/, langSwitch(lang, page));
  else html = html.replace(/(\s*)(<a href="[^"]*" class="nav-reserver")/, `$1${langSwitch(lang, page)}$1$2`);
  if (html.includes('<!--hreflang-->')) html = html.replace(/<!--hreflang-->[\s\S]*?<!--\/hreflang-->/, hreflang(page));
  else html = html.replace(/(\n<\/head>)/, '\n  ' + hreflang(page) + '$1');
  return html;
}

/* ── Traduction d'une page ────────────────── */
function translatePage(html, lang, page, dict) {
  const t = (s) => { const v = dict[norm(s)]; return v ? v : null; };
  html = mapTextRuns(html, (s) => t(s));
  html = mapTags(html, (tag) => {
    TRANSLATED_ATTRS.forEach((a) => { tag = setAttr(tag, a, (v) => t(v) ?? v); });
    if (/^<meta\b/i.test(tag)) {
      const key = getAttr(tag, 'name') || getAttr(tag, 'property') || '';
      if (META_TRANSLATED.test(key)) tag = setAttr(tag, 'content', (v) => t(v) ?? v);
      if (key === 'og:locale') tag = setAttr(tag, 'content', () => LANGS[lang].og);
      if (key === 'og:url') tag = setAttr(tag, 'content', () => SITE + urlFor(lang, page));
    }
    if (/^<link\b/i.test(tag) && /rel="canonical"/.test(tag)) tag = setAttr(tag, 'href', () => SITE + urlFor(lang, page));
    if (/^<html\b/i.test(tag)) tag = setAttr(tag, 'lang', () => lang);
    // Liens et fichiers : les pages restent dans le même dossier, le reste (images, css, js) pointe vers la racine
    URL_ATTRS.forEach((a) => { tag = setAttr(tag, a, fixUrl); });
    tag = setAttr(tag, 'onclick', (v) => v.replace(/'([^']+)'/g, (m, u) => "'" + fixUrl(u) + "'"));
    tag = setAttr(tag, 'style', (v) => v.replace(/url\((['"]?)(?!https?:|\/|data:)/g, 'url($1/'));
    return tag;
  }, (code, open) => {
    if (/ld\+json/.test(open)) {
      const data = JSON.parse(code, (k, v) => (typeof v === 'string' && /^(name|description)$/.test(k) ? t(v) ?? v : v));
      if (data.url) data.url = SITE + urlFor(lang, page);
      data.inLanguage = lang;
      return '\n  ' + JSON.stringify(data, null, 2).replace(/\n/g, '\n  ') + '\n  ';
    }
    if (/\ssrc=/.test(open)) return code;
    code = code.replace(/(['"`])images\//g, '$1/images/');
    return mapJsStrings(code, (s) => t(s));
  });
  return html;
}
function fixUrl(u) {
  if (!u || /^([a-z]+:|\/|#|\$\{)/i.test(u)) return u;
  const file = u.split(/[?#]/)[0];
  if (PAGE_SET.has(file)) return u;
  return '/' + u;
}

/* ── Lancement ────────────────────────────── */
const report = {};
const allKeys = [];
for (const page of PAGES) {
  const file = path.join(ROOT, page);
  let fr = fs.readFileSync(file, 'utf8');
  const updated = addMarkers(fr, 'fr', page);
  if (updated !== fr) { fs.writeFileSync(file, updated); fr = updated; }
  collect(fr).forEach((k) => { if (!allKeys.includes(k)) allKeys.push(k); });
}

for (const lang of TARGETS) {
  const dictFile = path.join(__dirname, lang + '.json');
  const dict = readJSON(dictFile, {});
  // Ajoute les nouveaux textes (traduction vide) dans l'ordre d'apparition
  let added = 0;
  for (const k of allKeys) if (!(k in dict)) { dict[k] = ''; added++; }
  if (added) fs.writeFileSync(dictFile, JSON.stringify(dict, null, 2) + '\n');
  const missing = allKeys.filter((k) => !dict[k]);
  const unused = Object.keys(dict).filter((k) => !allKeys.includes(k));
  report[lang] = { missing: missing.length, unused: unused.length };

  const outDir = path.join(ROOT, lang);
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(outDir)) if (f.endsWith('.html')) fs.unlinkSync(path.join(outDir, f));
  for (const page of PAGES) {
    let html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    html = translatePage(html, lang, page, dict);
    html = addMarkers(html, lang, page);
    html = html.replace('<!DOCTYPE html>', '<!DOCTYPE html>\n<!-- Page générée par i18n/build.js à partir de ../' + page + ' : ne pas modifier ici -->');
    fs.writeFileSync(path.join(outDir, page), html);
  }
  if (process.argv.includes('--list') && missing.length) console.log(`\n[${lang}] à traduire :\n  ` + missing.join('\n  '));
  if (process.argv.includes('--list') && unused.length) console.log(`\n[${lang}] plus utilisés (peuvent être supprimés) :\n  ` + unused.join('\n  '));
}
console.log(PAGES.length + ' pages × ' + TARGETS.length + ' langues générées.');
for (const l of TARGETS) console.log(`  ${l} : ${report[l].missing ? report[l].missing + ' texte(s) à traduire' : 'tout est traduit'}${report[l].unused ? ', ' + report[l].unused + ' plus utilisé(s)' : ''}`);
if (TARGETS.some((l) => report[l].missing)) console.log('  → détail : node i18n/build.js --list');
