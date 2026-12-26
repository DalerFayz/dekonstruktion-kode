#!/usr/bin/env node
// Автопроверка собранного сайта: контент, ссылки, доступность, ассеты и бюджеты.
// Ничего не скачивает и не требует зависимостей. Запуск: node scripts/check.mjs

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const SITE = "https://dalerfayz.github.io/dekonstruktion-kode/";

const errors = [];
let passed = 0;

function ok(cond, message) {
  if (!cond) throw new Error(message);
}
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (error) {
    errors.push(`${name}: ${error.message}`);
    console.log(`  ✗ ${name} — ${error.message}`);
  }
}
function decodeEntities(input) {
  return input
    .replace(/&laquo;/g, "«")
    .replace(/&raquo;/g, "»")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&nbsp;/g, " ")
    .replace(/&copy;/g, "©")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}
function plainText(html) {
  return decodeEntities(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?…»])/g, "$1")
    .trim();
}
function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}
function kb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

console.log("Проверка dist/ (деконструкция.kode)");

if (!existsSync(join(DIST, "index.html"))) {
  console.error("dist/index.html не найден. Сначала выполните: node scripts/build.mjs");
  process.exit(1);
}

const html = readFileSync(join(DIST, "index.html"), "utf8");
const text = plainText(html);
const norm = (s) => s.replace(/\s+/g, " ").trim();
const has = (snippet) => text.includes(norm(snippet));

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
const idSet = new Set(ids);
const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
const h2s = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)];
const anchors = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].map((m) => ({
  attrs: m[1],
  inner: m[2],
  label: plainText(m[2]),
  href: (m[1].match(/\bhref="([^"]*)"/) || [])[1] || "",
}));
const metas = [...html.matchAll(/<meta\b([^>]*)>/gi)].map((m) => {
  const attrs = m[1];
  return {
    name: (attrs.match(/\bname="([^"]*)"/) || [])[1],
    property: (attrs.match(/\bproperty="([^"]*)"/) || [])[1],
    content: (attrs.match(/\bcontent="([^"]*)"/) || [])[1] || "",
  };
});
const meta = (key) =>
  (metas.find((m) => m.name === key || m.property === key) || {}).content || undefined;

// --- 1. Структура документа и метаданные ---
console.log("\nДокумент и SEO");
test("lang=ru, charset, viewport", () => {
  ok(/<html lang="ru">/.test(html), "нет <html lang=\"ru\">");
  ok(/<meta charset="utf-8">/i.test(html), "нет charset");
  ok(meta("viewport") === "width=device-width, initial-scale=1", "viewport не соответствует");
});
test("title и description заполнены", () => {
  const title = (html.match(/<title>([^<]+)<\/title>/) || [])[1] || "";
  const desc = meta("description") || "";
  ok(title.length >= 15 && title.length <= 70, `длина title ${title.length}`);
  ok(desc.length >= 80 && desc.length <= 180, `длина description ${desc.length}`);
});
test("canonical, OG и Twitter указывают на SITE", () => {
  ok(new RegExp(`<link rel="canonical" href="${SITE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}">`).test(html), "canonical не совпадает");
  ok(meta("og:url") === SITE, "og:url не совпадает");
  ok(meta("og:image") === SITE + "assets/og.png", "og:image не совпадает");
  ok(meta("twitter:image") === SITE + "assets/og.png", "twitter:image не совпадает");
  ok(meta("og:image:width") === "1200" && meta("og:image:height") === "630", "размеры og:image не 1200×630");
  ok(meta("og:title") && meta("og:description") && meta("twitter:card") === "summary_large_image", "неполные OG/Twitter теги");
});
test("OG-изображение существует и имеет размер 1200×630", () => {
  const file = join(DIST, "assets", "og.png");
  ok(existsSync(file), "нет assets/og.png");
  const buf = readFileSync(file);
  ok(buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "не PNG");
  ok(buf.readUInt32BE(16) === 1200 && buf.readUInt32BE(20) === 630, `PNG ${buf.readUInt32BE(16)}×${buf.readUInt32BE(20)}`);
});
test("один h1, есть h2 и лендмарки", () => {
  ok(h1s.length === 1, `h1: ${h1s.length}`);
  ok(h2s.length >= 4, `h2: ${h2s.length}`);
  ok(/<header\b/.test(html) && /<nav\b[^>]*aria-label="[^"]+"/.test(html), "нет header/nav с aria-label");
  ok(/<main\b[^>]*\bid="main"/.test(html) && /<footer\b/.test(html), "нет main#main или footer");
  ok(/class="skip-link" href="#main"/.test(html), "нет skip-link на #main");
  ok(/<article\b/.test(html) && h1s.length === 1, "нет article");
});
test("id уникальны", () => {
  ok(ids.length === idSet.size, "есть повторяющиеся id");
  ok(ids.every((id) => id.trim().length > 0), "пустой id");
});
test("у каждой секции aria-labelledby на заголовок", () => {
  const sections = [...html.matchAll(/<section\b([^>]*)>/g)];
  ok(sections.length >= 5, `секций: ${sections.length}`);
  for (const [, attrs] of sections) {
    const label = (attrs.match(/aria-labelledby="([^"]+)"/) || [])[1];
    ok(label, `секция без aria-labelledby: ${attrs.slice(0, 60)}`);
    ok(new RegExp(`<h[12]\\b[^>]*\\bid="${label}"`).test(html), `aria-labelledby="${label}" не указывает на h1/h2`);
  }
});

// --- 2. Контент ---
console.log("\nКонтент");
test("hero: роль, H1, описание, кнопки, мета", () => {
  ok(has("Full-Stack / Backend developer"), "нет роли");
  ok(has("Собираю рабочие системы."), "нет H1");
  ok(has("От CRM-интеграций и Telegram-ботов до AI-функций, деплоя и автоматизации процессов."), "нет описания hero");
  ok(has("Обсудить задачу") && has("Посмотреть работы"), "нет кнопок hero");
  ok(has("Душанбе · удалённо / фриланс"), "нет мета-строки hero");
});
test("все 3 проекта с описаниями, тегами и подписями схем", () => {
  const projects = [
    ["Kinomir", "Веб-приложение-каталог фильмов и сериалов. Поиск, карточки контента и удобная структура для дальнейшего развития продукта.", ["web app", "catalog", "full-stack"]],
    ["Daleron Market", "Маркетплейс с автоматизированным CI/CD-процессом: контейнеризация, деплой на VPS и повторяемая доставка изменений.", ["marketplace", "docker", "ci/cd"]],
    ["Telegram Quiz Bot", "Викторина с базой данных, синонимами ответов и админ-панелью для управления контентом без правки кода.", ["telegram", "aiogram", "postgresql"]],
  ];
  for (const [name, desc, tags] of projects) {
    ok(has(name), `нет проекта ${name}`);
    ok(has(desc), `нет описания ${name}`);
    for (const tag of tags) {
      ok(new RegExp(`<li>${tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</li>`).test(html), `нет тега ${tag} у ${name}`);
    }
  }
  ok((html.match(/<article\b/g) || []).length === 3, "article не 3");
  ok((html.match(/<figcaption class="work__caption">Концептуальная схема — не скриншот проекта<\/figcaption>/g) || []).length === 3, "подписи к схемам не 3");
});
test("Daleron Market: цепочка изменений и цикл доставки", () => {
  for (const label of ["изменения", "контейнер", "VPS", "повторяемая доставка изменений"]) {
    ok(has(label), `нет подписи «${label}»`);
  }
  ok(html.includes('aria-label="Схема CI/CD-процесса: изменения, контейнер, VPS"'), "нет доступного описания схемы");
});
test("подход: заголовок, два абзаца и факты", () => {
  ok(has("Разбираюсь, как устроено."), "нет заголовка подхода");
  ok(has("Я самоучка-разработчик с практичным подходом. Люблю находить точку, где бизнес-процесс ломается, и превращать её в понятную, устойчивую систему."), "нет первого абзаца");
  ok(has("Быстро осваиваю новые технологии, спокойно работаю с legacy и довожу задачу до состояния «можно пользоваться», а не только «можно показать»."), "нет второго абзаца");
  ok(has("Душанбе, Таджикистан") && has("удалённо / фриланс") && has("русский, таджикский, английский (рабочий)"), "нет фактов");
});
test("4 направления услуг с пояснениями", () => {
  const services = [
    ["CRM и автоматизация процессов", "связать заявки, команды и данные"],
    ["Telegram-боты", "боты, админки, базы, сценарии"],
    ["AI-интеграции", "добавить LLM в существующий продукт"],
    ["Деплой и исправления", "починить, задеплоить, поддерживать"],
  ];
  ok((html.match(/<li class="service">/g) || []).length === 4, "услуг не 4");
  for (const [name, note] of services) {
    ok(has(name), `нет услуги ${name}`);
    ok(has(note), `нет пояснения к ${name}`);
  }
});
test("стек: все группы и технологии", () => {
  const stack = {
    Backend: ["Python", "FastAPI", "SQLAlchemy", "aiogram", "Node.js", "Express", "TypeScript", "PHP"],
    Frontend: ["React", "JavaScript", "HTML", "CSS", "WordPress / Elementor"],
    "Infra + data": ["PostgreSQL", "SQLite", "MongoDB", "Docker", "Nginx", "Linux", "GitHub Actions", "VPS"],
    Integrations: ["amoCRM", "Bitrix24", "GoHighLevel", "Pipedrive", "REST API", "Webhooks", "LLM APIs", "web parsing"],
  };
  ok((html.match(/class="stack-group"/g) || []).length === 4, "групп стека не 4");
  for (const [group, items] of Object.entries(stack)) {
    ok(new RegExp(`<h3>${group.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</h3>`).test(html), `нет группы ${group}`);
    for (const item of items) {
      ok(new RegExp(`<li>${item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</li>`).test(html), `нет технологии ${item}`);
    }
  }
});
test("контакт: заголовок, текст и подписи площадок", () => {
  ok(has("Есть задача? let’s ship it."), "нет заголовка контакта");
  ok(has("Расскажите, что должно работать лучше. Я подключусь к новому проекту, багфиксу, интеграции или деплою."), "нет текста контакта");
  ok((html.match(/Перейти на площадку/g) || []).length === 3, "подписей «Перейти на площадку» не 3");
});
test("подвал: бренд, год, подпись, «Наверх»", () => {
  ok(/<footer\b[\s\S]*dekonstruktion\.kode[\s\S]*© 2026[\s\S]*built with logic, not magic[\s\S]*href="#top"[^>]*>Наверх</.test(html), "неполный подвал");
});

// --- 3. Ссылки и безопасность ---
console.log("\nСсылки");
test("внешние ссылки: только 3 площадки, target=_blank + rel", () => {
  const allowed = ["https://kwork.ru", "https://www.fiverr.com", "https://www.upwork.com"];
  const external = anchors.filter((a) => /^https?:\/\//.test(a.href));
  ok(external.length === 3, `внешних ссылок: ${external.length}`);
  ok(new Set(external.map((a) => a.href)).size === 3, "внешние ссылки повторяются");
  for (const a of external) {
    ok(allowed.includes(a.href), `неподтверждённый адрес: ${a.href}`);
    ok(/\btarget="_blank"/.test(a.attrs), `нет target=_blank: ${a.href}`);
    ok(/\brel="[^"]*noopener[^"]*"/.test(a.attrs) && /\brel="[^"]*noreferrer[^"]*"/.test(a.attrs), `нет rel=noopener noreferrer: ${a.href}`);
    ok(a.label.includes("Перейти на площадку"), `нет честной подписи: ${a.href}`);
    ok(a.label.includes("откроется в новой вкладке"), `нет уведомления о новой вкладке: ${a.href}`);
  }
  ok((html.match(/target="_blank"/g) || []).length === 3, "target=_blank встречается не только у 3 площадок");
});
test("названия проектов не оформлены как ссылки", () => {
  for (const a of anchors) {
    ok(!/Kinomir|Daleron Market|Telegram Quiz Bot/.test(a.label), `название проекта внутри ссылки: ${a.label}`);
  }
});
test("внутренние якоря ведут на существующие id", () => {
  const hashLinks = anchors.filter((a) => a.href.startsWith("#"));
  ok(hashLinks.length >= 9, `якорей слишком мало: ${hashLinks.length}`);
  for (const a of hashLinks) {
    const target = a.href.slice(1);
    ok(target && idSet.has(target), `якорь не найден: ${a.href}`);
  }
});
test("относительные href/src существуют в dist и не начинаются с /", () => {
  const refs = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  ok(refs.length >= 8, "слишком мало ссылок на ресурсы");
  for (const ref of refs) {
    if (ref.startsWith("#") || /^(https?:|mailto:|data:)/.test(ref) || ref.startsWith("//")) continue;
    ok(!ref.startsWith("/"), `корневая ссылка сломается в подпапке Pages: ${ref}`);
    const clean = ref.split(/[?#]/)[0];
    if (!clean) continue;
    let file = resolve(DIST, clean);
    if (clean.endsWith("/") || existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    ok(file.startsWith(DIST + sep) && existsSync(file), `файл не найден: ${ref}`);
  }
});
test("нет запрещённых строк и выдуманных контактов", () => {
  const banned = [/lorem ipsum/i, /\bTODO\b/i, /\bFIXME\b/i, /example\.(com|org|net)/i, /mailto:/i, /dekonstruktion\.kode@fedora/i, /placeholder/i];
  for (const re of banned) ok(!re.test(html), `найдено: ${re}`);
  ok(!/<script\b/i.test(html), "на странице есть <script> (бюджет JS — 0)");
});

// --- 4. Доступность SVG и изображений ---
console.log("\nДоступность разметки");
test("каждый SVG размечен: role=img с title/desc или aria-hidden", () => {
  const svgs = [...html.matchAll(/<svg\b([^>]*)>/g)];
  ok(svgs.length >= 12, `SVG: ${svgs.length}`);
  for (const [, attrs] of svgs) {
    if (/\brole="img"/.test(attrs)) {
      const labels = ((attrs.match(/aria-labelledby="([^"]+)"/) || [])[1] || "").split(/\s+/).filter(Boolean);
      ok(labels.length >= 2, `role=img без aria-labelledby: ${attrs.slice(0, 70)}`);
      for (const id of labels) {
        ok(new RegExp(`<(?:title|desc)\\b[^>]*\\bid="${id}"`).test(html), `aria-labelledby="${id}" не найден среди title/desc`);
      }
    } else {
      ok(/\baria-hidden="true"/.test(attrs), `декоративный SVG без aria-hidden: ${attrs.slice(0, 70)}`);
    }
  }
});
test("изображения имеют alt и размеры", () => {
  const imgs = [...html.matchAll(/<img\b([^>]*)>/g)];
  for (const [, attrs] of imgs) {
    ok(/\balt="[^"]*"/.test(attrs), "img без alt");
    ok(/\bwidth="\d+"/.test(attrs) && /\bheight="\d+"/.test(attrs), "img без width/height");
  }
  ok(imgs.length === 0, "неожиданные <img>: графика инлайновая, кроме favicon и OG");
});

// --- 5. CSS и ассеты ---
console.log("\nCSS и ассеты");
const cssPath = join(DIST, "styles", "main.css");
let css = "";
test("styles/main.css существует и не пуст", () => {
  ok(existsSync(cssPath), "нет dist/styles/main.css");
  css = readFileSync(cssPath, "utf8");
  ok(css.length > 5000, "CSS подозрительно короткий");
});
test("CSS: все url() ведут на существующие локальные файлы", () => {
  const refs = [...css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)].map((m) => m[2]);
  ok(refs.length >= 4, `url() в CSS: ${refs.length}`);
  for (const ref of refs) {
    ok(!ref.startsWith("/"), `корневой url() сломается в подпапке: ${ref}`);
    ok(!/^https?:/.test(ref), `внешний url() в CSS: ${ref}`);
    if (ref.startsWith("data:")) continue;
    const file = resolve(dirname(cssPath), ref);
    ok(file.startsWith(DIST + sep) && existsSync(file), `файл из CSS не найден: ${ref}`);
  }
});
test("CSS: локальные шрифты Golos Text и Unbounded подключены", () => {
  for (const font of ["golos-cyrillic.woff2", "golos-latin.woff2", "unbounded-cyrillic.woff2", "unbounded-latin.woff2"]) {
    ok(css.includes(font), `не подключён ${font}`);
    ok(existsSync(join(DIST, "assets", "fonts", font)), `нет файла ${font}`);
  }
  ok(!/@import\b/.test(css), "в CSS остался @import");
  ok(!/url\(\s*['"]?https?:/.test(css), "внешний шрифт/ресурс в CSS");
  ok(/@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(css), "нет поддержки prefers-reduced-motion");
});
test("в dist/ нет лишних источников и node_modules", () => {
  const top = readdirSync(DIST).sort();
  ok(JSON.stringify(top) === JSON.stringify([".nojekyll", "assets", "index.html", "styles"]), `содержимое dist: ${top.join(", ")}`);
  const files = walk(DIST);
  ok(files.every((f) => !/(\.opencode|node_modules|package\.json|scripts)/.test(relative(DIST, f))), "в dist попали служебные файлы");
  ok(existsSync(join(DIST, ".nojekyll")), "нет .nojekyll");
});

// --- 6. Бюджеты ---
console.log("\nБюджеты");
const files = walk(DIST);
const sizeOf = (file) => statSync(file).size;
const fontFiles = files.filter((f) => extname(f) === ".woff2");
const fontBytes = fontFiles.reduce((sum, f) => sum + sizeOf(f), 0);
const jsFiles = files.filter((f) => [".js", ".mjs"].includes(extname(f)));
const jsBytes = jsFiles.reduce((sum, f) => sum + sizeOf(f), 0);
const htmlBytes = sizeOf(join(DIST, "index.html"));
const cssBytes = sizeOf(cssPath);
const ogBytes = sizeOf(join(DIST, "assets", "og.png"));
const totalBytes = files.reduce((sum, f) => sum + sizeOf(f), 0);

test("бюджет JS ≤ 70 KB (фактически 0)", () => {
  ok(jsBytes <= 70 * 1024, `JS ${kb(jsBytes)}`);
  ok(jsFiles.length === 0, `JS-файлы: ${jsFiles.map((f) => relative(DIST, f)).join(", ")}`);
});
test("бюджет шрифтов ≤ 250 KB", () => {
  ok(fontBytes <= 250 * 1024, `шрифты ${kb(fontBytes)}`);
});
test("стартовая загрузка (HTML + CSS + 4 шрифта + OG-заглушка вне first paint)", () => {
  const pageBytes = htmlBytes + cssBytes + fontBytes;
  ok(pageBytes <= 700 * 1024, `HTML+CSS+шрифты ${kb(pageBytes)}`);
});

console.log("\nРазмеры:");
console.log(`  index.html (со встроенным SVG)  ${kb(htmlBytes).padStart(9)}`);
console.log(`  styles/main.css                 ${kb(cssBytes).padStart(9)}`);
console.log(`  шрифты, ${fontFiles.length} × .woff2              ${kb(fontBytes).padStart(9)}`);
console.log(`  assets/og.png                   ${kb(ogBytes).padStart(9)}`);
console.log(`  JS                              ${kb(jsBytes).padStart(9)}`);
console.log(`  dist/ целиком, ${files.length} файлов           ${kb(totalBytes).padStart(9)}`);

console.log(`\nПройдено проверок: ${passed}/${passed + errors.length}`);
if (errors.length) {
  console.error("\nОшибки:");
  for (const error of errors) console.error(`  • ${error}`);
  process.exit(1);
}
console.log("Все проверки пройдены.");
