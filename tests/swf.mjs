import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

export const movie = readFileSync(new URL("../McDonalds_fixed.swf", import.meta.url));
export const body = inflateSync(movie.subarray(8));
assert.equal(movie.readUInt32LE(4), body.length + 8);

// A movie starts after the stage header. DefineSprite has a 4-byte header instead.
export function tags(data, offset) {
  const rectBits = 5 + 4 * (data[0] >> 3);
  const result = [];
  let pos = offset ?? Math.ceil(rectBits / 8) + 4;
  while (pos < data.length) {
    const start = pos;
    const header = data.readUInt16LE(pos);
    pos += 2;
    let size = header & 63;
    if (size === 63) {
      size = data.readUInt32LE(pos);
      pos += 4;
    }
    result.push({ type: header >> 6, start, payload: pos, end: pos + size });
    pos += size;
  }
  assert.equal(pos, data.length);
  return result;
}
