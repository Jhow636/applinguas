import test from "node:test";
import assert from "node:assert/strict";
import { ITEMS } from "../src/core.js";
import { allClips, clipId, speechText } from "../src/clips.js";

test("cada fala tem um arquivo próprio e sem acento tônico no texto", () => {
  const clips = allClips(ITEMS);
  assert.equal(new Set([...clips.values()].map((c) => `${c.lang}${c.text}`)).size, clips.size);
  for (const { text } of clips.values()) assert.ok(text && !text.includes("\u0301"));
  for (const l of ["ja", "ru"]) for (const it of ITEMS[l].values()) assert.ok(clips.has(clipId(l, speechText(it))));
  assert.equal(clipId("ru", "вода\u0301"), clipId("ru", "вода"));
});

test("hiragana e katakana usam o mesmo áudio", () => {
  assert.equal(speechText(ITEMS.ja.get("c:は")), "ハ");
  assert.equal(speechText(ITEMS.ja.get("c:ハ")), "ハ");
});
