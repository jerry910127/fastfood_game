import assert from "node:assert/strict";
import test from "node:test";
import { body, tags } from "./swf.mjs";

// Check the shipped movie directly, independently of the keyboard bridge.
const definitions = new Map();
for (const { type, payload, end } of tags(body)) {
  if (type === 34 || type === 37 || type === 39) { // DefineButton2, DefineEditText, DefineSprite
    definitions.set(body.readUInt16LE(payload), { type, data: body.subarray(payload, end) });
  }
}

function buttonAction(id, event) {
  const { type, data } = definitions.get(id);
  assert.equal(type, 34);
  let offset = 3 + data.readUInt16LE(3);
  while (offset < data.length) {
    const size = data.readUInt16LE(offset);
    const end = size ? offset + size : data.length;
    assert.ok(end <= data.length && end > offset + 4);
    if (data.readUInt16LE(offset + 2) === event) return data.subarray(offset + 4, end);
    offset = end;
  }
  assert.fail(`Missing button ${id} event ${event}`);
}

test("the feedlot worker resets its own panel and still opens the alert on press", () => {
  const hover = buttonAction(938, 1);
  assert.ok(hover.includes("deselezionaall\0"));
  assert.ok(!hover.includes("resetretail\0"));
  const press = buttonAction(938, 4);
  assert.ok(press.includes("allarmeallevamento\0"));
  assert.ok(press.includes("nuovaFinestra\0"));
  assert.ok(buttonAction(1099, 1).includes("resetretail\0"));
});

test("the alert title cannot inflate the drag bounds beyond the stage", () => {
  // startDrag uses half the entire popup height as its minimum Y.
  // The original title's RECT was 1,828 pixels tall on a 410-pixel stage.
  const { data } = definitions.get(40);
  const width = data[2] >> 3;
  const bits = [...data.subarray(2, 2 + Math.ceil((5 + 4 * width) / 8))]
    .map(byte => byte.toString(2).padStart(8, "0")).join("");
  function coordinate(index) {
    const start = 5 + index * width;
    const value = parseInt(bits.slice(start, start + width), 2);
    return (value >= 2 ** (width - 1) ? value - 2 ** width : value) / 20;
  }
  const height = coordinate(3) - coordinate(2);
  assert.ok(height >= 16 && height <= 24, `Unexpected title height: ${height}`);
});

test("status fields never start with Italian placeholders or invented inventory", () => {
  for (const [id, { type, data }] of definitions) {
    if (type !== 37) continue;
    const initial = data.toString("utf8").split("\0").at(-2).trim();
    assert.doesNotMatch(initial, /^(vacche|Dipendente|stabilimento di ingrasso|gameo)$/, `Field ${id}`);
  }
  for (const [id, variable, initial] of [
    [350, "testohelp", ""],
    [392, "STR_DIPENDENTE", "員工"],
    [394, "str_motivazione", ""],
    [395, "STR_LINEAVUOTA", "漢堡製作台"],
    [397, "STR_CASSAVUOTA", "點餐櫃檯"],
    [413, "STR_RETAIL", "速食門市"],
    [415, "hamburger", ""],
    [417, "panini", ""],
  ]) {
    const { data } = definitions.get(id);
    assert.ok(data.toString("utf8").endsWith(`_root.${variable}\0${initial}\0`), variable);
  }
});

test("village soybean and pasture tooltips reference their respective costs", () => {
  assert.ok(buttonAction(505, 1).includes("COSTO_SOIAFORESTA\0"));
  assert.ok(buttonAction(504, 1).includes("COSTO_PASCOLOFORESTA\0"));
});

function frameActions(data, frame, offset) {
  for (const { type, payload, end } of tags(data, offset)) {
    if (type === 12 && frame === 1) return data.subarray(payload, end);
    if (type === 1) frame--;
  }
  assert.fail("Missing DoAction");
}

// Evaluate the small AVM1 condition before each delayed panel write. The
// caller supplies the current scene and panel, not the one at animation start.
function panelWrites(sprite, frame, scene, panel, tile = "tile1") {
  const code = frameActions(definitions.get(sprite).data, frame, 4);
  const scope = {
    _global: { zona: scene },
    _root: { menu: { _currentframe: panel }, tilecorrente: tile },
    this: { _name: "tile1" },
  };
  const writes = [];
  let pos = 0;
  while ((pos = code.indexOf("_global\0", pos)) !== -1) {
    const stack = [];
    pos -= 4; // ActionPush, UI16 length, string type
    while (code[pos] !== 0x9d) { // ActionIf
      const op = code[pos++];
      if (op === 0x96) { // Push a string or integer
        const end = pos + 2 + code.readUInt16LE(pos);
        pos += 2;
        const type = code[pos++];
        assert.ok(type === 0 || type === 7);
        stack.push(type === 0 ? code.toString("utf8", pos, end - 1) : code.readInt32LE(pos));
        pos = end;
      } else if (op === 0x1c) {
        stack.push(scope[stack.pop()]);
      } else if (op === 0x12) {
        stack.push(!stack.pop());
      } else {
        const right = stack.pop(), left = stack.pop();
        switch (op) {
          case 0x4e: stack.push(left[right]); break;
          case 0x49: stack.push(left === right); break;
          case 0x10: stack.push(left && right); break;
          case 0x67: stack.push(left > right); break;
          case 0x48: stack.push(left < right); break;
          default: assert.fail(`Unexpected panel instruction ${op}`);
        }
      }
    }
    assert.equal(stack.length, 1);
    // The conditional jump must skip just the 26-byte gotoAndStop call.
    assert.equal(code.readInt16LE(pos + 3), 26);
    assert.equal(code[pos + 5 + 24], 0x52); // CallMethod
    writes.push(!stack.pop());
  }
  return writes;
}

test("a previously selected cow cannot replace checkout or feeder information", () => {
  for (const frame of [46, 57, 62]) {
    assert.deepEqual(panelWrites(924, frame, "retail", 29), [false]);
    assert.deepEqual(panelWrites(924, frame, "retail", 15), [false]);
    assert.deepEqual(panelWrites(924, frame, "allevamento", 17), [false]);
    assert.deepEqual(panelWrites(924, frame, "allevamento", 15), [true]);
  }
});

test("pasture and soy conversions update only the matching active field", () => {
  for (const frame of [251, 299]) {
    assert.deepEqual(panelWrites(753, frame, "retail", 22), [false, false]);
    assert.deepEqual(panelWrites(753, frame, "agricoltura", 5, "tile2"), [false, false]);
    assert.deepEqual(panelWrites(753, frame, "agricoltura", 7), [true, true]);
  }
});

test("verdict templates store only the sentence before fine amounts are initialized", () => {
  const code = frameActions(body, 2);
  assert.equal(code[0], 0x88); // ConstantPool
  const pool = code.toString("utf8", 5, 3 + code.readUInt16LE(1)).split("\0");
  for (const name of ["CONSUMATORI_PROTESTA", "OBESI_PROTESTA"]) {
    const id = pool.indexOf(name);
    assert.ok(id >= 0);
    // Push two Constant16 values (key and translated text), then SetVariable.
    // Looking up the amount here used to append "undefined" before the real fine.
    const start = code.indexOf(Buffer.from([0x96, 6, 0, 9, id & 255, id >> 8, 9]));
    assert.ok(start >= 0, name);
    assert.equal(code[start + 9], 0x1d);
    assert.match(pool[code.readUInt16LE(start + 7)], /！$/);
  }
});
