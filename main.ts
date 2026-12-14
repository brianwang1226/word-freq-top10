// Fastest Top-10 Word Frequency Sprint in Node (make.fun entry).
//
// Reads the one case file /input/<id>.in (lowercase ASCII words separated
// by whitespace) and writes /output/<id>.out: the ten most frequent words,
// one "<word> <count>" per line, count descending then word ascending.
//
// Speed plan: one read of the whole file into a Buffer, one byte scan, and
// a custom open-addressing hash table keyed by (hash, length, first four
// bytes) that stores each distinct word's offset into the buffer instead
// of allocating a string per occurrence. A hash hit is always verified by
// comparing the actual bytes, so hash collisions (including the crafted
// ones) can only cost time, never correctness. Only the final ten words
// are ever turned into strings.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let inName = '';
for (const name of readdirSync(inDir)) {
  if (name.endsWith('.in')) { inName = name; break; }
}
const buf = readFileSync(inDir + '/' + inName);
const n = buf.length;

// Hash table over typed arrays; a slot is empty iff its count is 0.
// 131072 slots holds the largest expected distinct count (~88k) at a
// load factor under 0.7 without rehashing, and benching showed the
// extra zeroing costs less than a mid-scan grow on distinct-heavy text.
let cap = 131072;
let mask = cap - 1;
let size = 0;
let hashes = new Int32Array(cap);
let starts = new Int32Array(cap);
let lens = new Int32Array(cap);
let packs = new Int32Array(cap); // first up-to-4 bytes, big-endian
let counts = new Int32Array(cap);

function grow() {
  const oldHashes = hashes, oldStarts = starts, oldLens = lens;
  const oldPacks = packs, oldCounts = counts, oldCap = cap;
  cap <<= 1;
  mask = cap - 1;
  hashes = new Int32Array(cap);
  starts = new Int32Array(cap);
  lens = new Int32Array(cap);
  packs = new Int32Array(cap);
  counts = new Int32Array(cap);
  for (let j = 0; j < oldCap; j++) {
    const c = oldCounts[j];
    if (c === 0) continue;
    const h = oldHashes[j];
    let idx = (h ^ (h >>> 16)) & mask;
    while (counts[idx] !== 0) idx = (idx + 1) & mask;
    hashes[idx] = h;
    starts[idx] = oldStarts[j];
    lens[idx] = oldLens[j];
    packs[idx] = oldPacks[j];
    counts[idx] = c;
  }
}

let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) { i++; continue; }
  const s = i;
  let h = 0;
  do {
    h = (Math.imul(h, 257) + c) | 0;
    i++;
    if (i >= n) break;
    c = buf[i];
  } while (c >= 97 && c <= 122);
  const len = i - s;
  // Pack the first up-to-4 bytes after the scan: keeping a branch on the
  // position inside the per-byte loop measurably slows long/distinct-heavy
  // inputs, while these four reads are paid once per word either way.
  let pack = buf[s];
  if (len > 1) pack = (pack << 8) | buf[s + 1];
  if (len > 2) pack = (pack << 8) | buf[s + 2];
  if (len > 3) pack = (pack << 8) | buf[s + 3];

  let idx = (h ^ (h >>> 16)) & mask;
  for (;;) {
    const cnt = counts[idx];
    if (cnt === 0) {
      hashes[idx] = h;
      starts[idx] = s;
      lens[idx] = len;
      packs[idx] = pack;
      counts[idx] = 1;
      size++;
      if (size * 2 > cap) grow();
      break;
    }
    if (hashes[idx] === h && lens[idx] === len && packs[idx] === pack) {
      // For len <= 4 the pack holds every byte, so equality is proven.
      // Longer words still need the tail compared byte for byte.
      let same = true;
      if (len > 4) {
        const t = starts[idx];
        for (let k = 4; k < len; k++) {
          if (buf[t + k] !== buf[s + k]) { same = false; break; }
        }
      }
      if (same) { counts[idx] = cnt + 1; break; }
    }
    idx = (idx + 1) & mask;
  }
}

// Byte-wise word order: letter by letter, a word that begins another first.
function wordLess(aStart, aLen, bStart, bLen) {
  const m = aLen < bLen ? aLen : bLen;
  for (let k = 0; k < m; k++) {
    const d = buf[aStart + k] - buf[bStart + k];
    if (d !== 0) return d < 0;
  }
  return aLen < bLen;
}

// Keep the best ten slots, best first. Most distinct words are rejected
// by the count comparison against the current tenth place alone.
const best = [];
for (let idx = 0; idx < cap; idx++) {
  const cnt = counts[idx];
  if (cnt === 0) continue;
  if (best.length === 10) {
    const tenth = best[9];
    if (cnt < counts[tenth]) continue;
    if (cnt === counts[tenth] &&
        !wordLess(starts[idx], lens[idx], starts[tenth], lens[tenth])) {
      continue;
    }
  }
  let pos = best.length;
  while (pos > 0) {
    const other = best[pos - 1];
    if (cnt > counts[other] ||
        (cnt === counts[other] &&
         wordLess(starts[idx], lens[idx], starts[other], lens[other]))) {
      pos--;
    } else {
      break;
    }
  }
  best.splice(pos, 0, idx);
  if (best.length > 10) best.length = 10;
}

let out = '';
for (const idx of best) {
  out += buf.toString('latin1', starts[idx], starts[idx] + lens[idx]) +
    ' ' + counts[idx] + '\n';
}
writeFileSync(outDir + '/' + inName.slice(0, -3) + '.out', out);
