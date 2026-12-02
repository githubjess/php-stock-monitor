import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolveLegalPage } from "./legal-pages.js";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const codes = ["en", "de", "es", "fr", "pt", "ru", "vi", "zh-Hans", "zh-Hant"];
const english = JSON.parse(read("../locales/en.json"));
const html = read("../index.html");

test("all nine catalogs cover every homepage translation key", () => {
  const used = new Set([...html.matchAll(/data-i18n(?:-text|-aria-label|-alt|-content)?="([^"]+)"/g)].map((match) => match[1]));
  used.add("page.title");
  assert.deepEqual([...used].sort(), Object.keys(english).sort());
  for (const code of codes) {
    const messages = JSON.parse(read(`../locales/${code}.json`));
    assert.deepEqual(Object.keys(messages).sort(), Object.keys(english).sort(), code);
    for (const [key, value] of Object.entries(messages)) {
      assert.equal(typeof value, "string", `${code}:${key}`);
      assert.ok(value.trim(), `${code}:${key}`);
      assert.ok(!value.includes("<"), `${code}:${key}: translations contain text only`);
    }
  }
  assert.deepEqual([...html.matchAll(/<option value="([^"]+)"/g)].map((match) => match[1]), codes);
});

test("legal pages resolve to their reviewed routes", () => {
  for (const code of codes) {
    assert.deepEqual(resolveLegalPage("privacy", code), {
      href: "/jm-authenticator/privacy/", language: "en",
    });
    assert.deepEqual(resolveLegalPage("impressum", code), {
      href: `/impressum/?lang=${code}`, language: code,
    });
  }
  assert.equal(resolveLegalPage("unknown", "en"), null);
});

test("all nine legal versions cover the German template without placeholders", () => {
  const legalHtml = read("../impressum/index.html");
  const german = JSON.parse(read("../locales/impressum/de.json"));
  const used = new Set([...legalHtml.matchAll(/data-i18n(?:-text|-aria-label|-alt|-content)?="(legal\.[^"]+)"/g)].map((match) => match[1]));
  used.add("legal.pageTitle");
  assert.deepEqual([...used].sort(), Object.keys(german).sort());
  assert.match(legalHtml, /<html lang="de">/);
  assert.doesNotMatch(legalHtml, /name="robots"/);
  assert.match(legalHtml, /href="\/impressum\/\?lang=de" hreflang="de"/);
  for (const code of codes) {
    const messages = JSON.parse(read(`../locales/impressum/${code}.json`));
    assert.deepEqual(Object.keys(messages).sort(), Object.keys(german).sort());
    assert.ok(Object.values(messages).every((value) => typeof value === "string" && value.trim()));
    assert.ok(!Object.values(messages).includes("pending"));
    assert.equal(messages["legal.emailValue"], "business@jegprofil.info");
    assert.ok(!Object.values(messages).some((value) => value.startsWith("[")));
  }
  assert.match(legalHtml, /href="mailto:business@jegprofil.info"/);
});
