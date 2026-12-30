#!/usr/bin/env node
/**
 * Builds an unsigned OpenIDEA plugin archive without external dependencies.
 * An .oiplugin file is just a zip; we also emit a .zip because it is the
 * friendliest format for "Install Plugin from Package File...".
 *
 * For a release, sign the unsigned .oiplugin with scripts/sign_package.py
 * (publisher key stays outside the repository).
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { validatePlugin } from "./check-theme.mjs";

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const { errors, manifest, contentFiles } = validatePlugin({ root });
if (errors.length) {
  console.error("Refusing to pack an invalid plugin:");
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

const include = ["plugin.toml", ...contentFiles, "LICENSE", "README.md"].sort();
const files = [];
for (const relative of include) {
  const absolute = path.join(root, relative);
  if (!fs.existsSync(absolute)) {
    console.error(`Missing package file: ${relative}`);
    process.exit(1);
  }
  files.push({ relative: relative.replaceAll("\\", "/"), data: fs.readFileSync(absolute) });
}

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function dosTime(date = new Date()) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

function buildZip(entries) {
  const local = [];
  const central = [];
  let offset = 0;
  const { time, day } = dosTime();
  for (const { name, data } of entries) {
    const nameBytes = Buffer.from(name, "utf8");
    const compressed = zlib.deflateRawSync(data, { level: 9 });
    const crc = crc32(data);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4); // version needed
    header.writeUInt16LE(0x0800, 6); // UTF-8 names
    header.writeUInt16LE(8, 8); // deflate
    header.writeUInt16LE(time, 10);
    header.writeUInt16LE(day, 12);
    header.writeUInt32LE(crc, 14);
    header.writeUInt32LE(compressed.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(nameBytes.length, 26);
    header.writeUInt16LE(0, 28);
    local.push(header, nameBytes, compressed);

    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0);
    dir.writeUInt16LE(20, 4); // made by
    dir.writeUInt16LE(20, 6); // needed
    dir.writeUInt16LE(0x0800, 8);
    dir.writeUInt16LE(8, 10);
    dir.writeUInt16LE(time, 12);
    dir.writeUInt16LE(day, 14);
    dir.writeUInt32LE(crc, 16);
    dir.writeUInt32LE(compressed.length, 20);
    dir.writeUInt32LE(data.length, 24);
    dir.writeUInt16LE(nameBytes.length, 28);
    dir.writeUInt16LE(0, 30); // extra
    dir.writeUInt16LE(0, 32); // comment
    dir.writeUInt16LE(0, 34); // disk
    dir.writeUInt16LE(0, 36); // internal attrs
    dir.writeUInt32LE(0, 38); // external attrs
    dir.writeUInt32LE(offset, 42);
    central.push(dir, nameBytes);
    offset += header.length + nameBytes.length + compressed.length;
  }
  const centralSize = central.reduce((size, buffer) => size + buffer.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...local, ...central, end]);
}

const zip = buildZip(files.map((file) => ({ name: file.relative, data: file.data })));
const dist = path.join(root, "dist");
fs.mkdirSync(dist, { recursive: true });
const base = `${manifest.id}-${manifest.version}`;
const zipFile = path.join(dist, `${base}.zip`);
const oiFile = path.join(dist, `${base}.oiplugin`);
fs.writeFileSync(zipFile, zip);
fs.writeFileSync(oiFile, zip);
console.log(`Packed ${files.length} files into`);
console.log(`  ${path.relative(root, zipFile)} (${zip.length} bytes)`);
console.log(`  ${path.relative(root, oiFile)} (same content, unofficial .oiplugin name)`);
console.log("Unsigned package: install from disk/marketplace needs a signed .oiplugin; use scripts/sign_package.py for releases.");
