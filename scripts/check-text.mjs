#!/usr/bin/env node
// SPM text check: prose in this repo is Thai + English only.
// Flags CJK/Kana/Hangul/Vietnamese-range characters that slip into generated text.
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const FOREIGN =
  /[\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\u1EA0-\u1EFF]/;
const EXTENSIONS = /\.(md|ts|tsx|mts|mjs)$/;

const files = execFileSync("git", ["ls-files"], { encoding: "utf8" })
  .split("\n")
  .filter((file) => EXTENSIONS.test(file));

let hits = 0;
for (const file of files) {
  const lines = fs.readFileSync(file, "utf8").split("\n");
  lines.forEach((line, index) => {
    const match = line.match(FOREIGN);
    if (match) {
      hits++;
      const code = match[0].codePointAt(0).toString(16).toUpperCase();
      console.error(`${file}:${index + 1}: foreign character U+${code} (${match[0]})`);
    }
  });
}

if (hits > 0) {
  console.error(`check:text: ${hits} line(s) with foreign characters — Thai/English only`);
  process.exit(1);
}
console.log("check:text: clean");