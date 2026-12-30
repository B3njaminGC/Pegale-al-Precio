// Revisa que el sitio de site/ esté completo: archivos enlazados, metadatos y enlaces clave.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'site');
const URL_SITIO = 'https://b3njamingc.github.io/Pegale-al-Precio/';
const APK = 'https://github.com/B3njaminGC/Pegale-al-Precio/releases/latest/download/pegale-al-precio.apk';
const html = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');

const attrs = (tag) => [...html.matchAll(new RegExp(`<${tag}\\b([^>]*)>`, 'gi'))].map((m) => {
  const o = {};
  for (const a of m[1].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) o[a[1]] = a[2] ?? '';
  return o;
});
const esLocal = (ref) => ref && !/^(https?:|#|mailto:|data:)/.test(ref);

test('existen los archivos básicos', () => {
  for (const f of ['index.html', 'styles.css', 'app.js', '404.html', 'robots.txt', 'sitemap.xml',
    'img/og.png', 'img/logo-512.png', 'img/icon-192.png', 'img/favicon-48.png', 'img/apple-touch-icon.png']) {
    assert.ok(fs.existsSync(path.join(SITE, f)), `falta site/${f}`);
  }
});

test('todo lo enlazado localmente existe', () => {
  const refs = [
    ...attrs('img').map((a) => a.src),
    ...attrs('script').map((a) => a.src),
    ...attrs('link').map((a) => a.href),
  ].filter(esLocal);
  assert.ok(refs.length >= 5);
  for (const r of refs) assert.ok(fs.existsSync(path.join(SITE, r)), `${r} no está en site/`);
});

test('los anclajes internos tienen destino', () => {
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  for (const a of attrs('a')) {
    if (a.href?.startsWith('#') && a.href.length > 1) assert.ok(ids.has(a.href.slice(1)), `${a.href} sin destino`);
  }
});

test('metadatos y canonical', () => {
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]{40,}"/);
  assert.ok(html.includes(`<link rel="canonical" href="${URL_SITIO}">`));
  assert.ok(html.includes(`content="${URL_SITIO}img/og.png"`));
});

test('las imágenes tienen alt', () => {
  for (const a of attrs('img')) assert.ok('alt' in a, `<img src=${a.src}> sin alt`);
});

test('los botones de descarga apuntan al APK de Releases', () => {
  const porId = Object.fromEntries(attrs('a').filter((a) => a.id).map((a) => [a.id, a.href]));
  assert.equal(porId.dl, APK);
  assert.equal(porId.dl2, APK);
  assert.ok(html.includes('releases/latest/download/pegale-al-precio.apk'));
});

test('el alias de colaboración coincide con el de la app y el README', () => {
  const alias = fs.readFileSync(path.join(ROOT, 'lib/config.dart'), 'utf8').match(/kDonateAlias\s*=\s*'([^']+)'/)[1];
  assert.ok(html.includes(alias), 'el sitio no muestra el alias de la app');
  assert.ok(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').includes(alias));
});

test('los formularios apuntan a las plantillas que existen', () => {
  const plantillas = [...html.matchAll(/issues\/new\?template=(\w+)\.yml/g)].map((m) => m[1]);
  assert.ok(plantillas.length >= 3);
  for (const p of new Set(plantillas)) {
    assert.ok(fs.existsSync(path.join(ROOT, `.github/ISSUE_TEMPLATE/${p}.yml`)), `no existe la plantilla ${p}`);
  }
});

test('sin recursos externos ni rastreadores', () => {
  const permitido = ['github.com', 'api.github.com', 'opensource.org', 'schema.org', 'b3njamingc.github.io'];
  const externos = [
    ...attrs('script').map((a) => a.src),
    ...attrs('img').map((a) => a.src),
    ...attrs('iframe').map((a) => a.src),
    ...attrs('link').filter((a) => a.rel !== 'canonical').map((a) => a.href),
  ].filter((r) => /^https?:/.test(r ?? ''));
  for (const r of externos) assert.ok(permitido.some((h) => r.includes(h)), `recurso externo no previsto: ${r}`);
  assert.ok(fs.readFileSync(path.join(SITE, 'app.js'), 'utf8').includes('api.github.com/repos/B3njaminGC/Pegale-al-Precio/releases/latest'));
});

test('el simulador usa la misma cuenta de puntaje que el juego', () => {
  const js = fs.readFileSync(path.join(SITE, 'app.js'), 'utf8');
  const dart = fs.readFileSync(path.join(ROOT, 'lib/core.dart'), 'utf8');
  for (const k of ['1000', '2.2', '0.03', '200']) {
    assert.ok(js.includes(k) && dart.includes(k), `constante ${k} distinta entre app.js y core.dart`);
  }
  assert.ok(dart.includes('1 + 0.1 * math.min(streak, 5)') && js.includes('1 + 0.1 * Math.min('));
});
