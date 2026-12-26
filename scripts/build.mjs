#!/usr/bin/env node
// Сборка статического сайта без зависимостей: src/ -> dist/.
// HTML-вставки: строка вида <!-- include: art/file.svg --> заменяется содержимым src/art/file.svg.
// CSS: src/styles/NN-*.css склеиваются по имени в dist/styles/main.css.
// Ассеты: src/assets/** копируются в dist/assets/**.

import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");
const DIST = join(ROOT, "dist");
const INCLUDE_RE = /^([ \t]*)<!--\s*include:\s*([^\s]+)\s*-->[ \t]*$/gm;

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function kb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

// --- 1. Очистка и подготовка dist ---
rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, "styles"), { recursive: true });

// --- 2. HTML + inline-вставки SVG ---
const indexPath = join(SRC, "index.html");
if (!existsSync(indexPath)) throw new Error("Не найден src/index.html");
let included = 0;
let html = readFileSync(indexPath, "utf8");
html = html.replace(INCLUDE_RE, (_, indent, ref) => {
  const file = resolve(SRC, ref);
  if (file !== SRC && !file.startsWith(SRC + sep)) {
    throw new Error(`Вставка вне src/: ${ref}`);
  }
  const data = readFileSync(file, "utf8").replace(/\r\n?/g, "\n").trimEnd();
  included += 1;
  return data
    .split("\n")
    .map((line) => (line ? indent + line : line))
    .join("\n");
});
if (/<!--\s*include:/.test(html)) throw new Error("В index.html осталась неразрешённая вставка");
if (!html.endsWith("\n")) html += "\n";
writeFileSync(join(DIST, "index.html"), html);
writeFileSync(join(DIST, ".nojekyll"), "");

// --- 3. CSS: склейка в один файл ---
const stylesDir = join(SRC, "styles");
const cssFiles = readdirSync(stylesDir).filter((name) => name.endsWith(".css")).sort();
if (!cssFiles.length) throw new Error("Нет CSS-файлов в src/styles");
const css = cssFiles
  .map((name) => {
    const body = readFileSync(join(stylesDir, name), "utf8").trimEnd();
    return `/* ${name} */\n${body}`;
  })
  .join("\n\n");
writeFileSync(join(DIST, "styles", "main.css"), css + "\n");

// --- 4. Ассеты ---
const assetsSrc = join(SRC, "assets");
if (existsSync(assetsSrc)) cpSync(assetsSrc, join(DIST, "assets"), { recursive: true });

// --- 5. Отчёт ---
const files = walk(DIST).sort();
let total = 0;
console.log("Сборка завершена: dist/");
for (const file of files) {
  const size = statSync(file).size;
  total += size;
  console.log(`  ${relative(DIST, file).padEnd(44)} ${kb(size).padStart(9)}`);
}
console.log(`  ${"ИТОГО".padEnd(44)} ${kb(total).padStart(9)}`);
console.log(`Вставок SVG: ${included} · CSS-файлов: ${cssFiles.length}`);
