import fs from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// ip2region xdb 离线查询（v2 仅 IPv4 / v3 支持 IPv4+IPv6），数据格式见 resources/LICENSE-ip2region.md
const HeaderInfoLength = 256;
const HeaderVersionV2 = 2;
const HeaderVersionV3 = 3;
const VectorIndexCols = 256;
const VectorIndexSize = 8;
const XdbIPv4Id = 4;
const XdbIPv6Id = 6;
const IPv4IndexSize = 14;
const IPv6IndexSize = 38;

export interface GeoInfo {
  country: string;
  province: string;
  city: string;
  isp: string;
}

export const EMPTY_GEO: GeoInfo = { country: "", province: "", city: "", isp: "" };

interface XdbFile {
  /** 4 或 16，表示索引里存的是 IPv4 还是 IPv6 地址 */
  bytes: 4 | 16;
  buffer: Buffer;
}

interface GeoDatabases {
  v4: XdbFile | null;
  v6: XdbFile | null;
}

export interface GeoService {
  lookup(ip: string): GeoInfo;
}

function defaultGeoDir(): string {
  // src/modules/visits/geo.ts 与 dist/modules/visits/geo.js 向上三级都是 backend 根目录
  return fileURLToPath(new URL("../../../resources/", import.meta.url));
}

function loadXdb(filePath: string): XdbFile | null {
  let fd: number;
  try {
    fd = fs.openSync(filePath, "r");
  } catch {
    return null;
  }
  try {
    const header = Buffer.alloc(HeaderInfoLength);
    if (fs.readSync(fd, header, 0, HeaderInfoLength, 0) !== HeaderInfoLength) return null;
    const version = header.readUInt16LE(0);
    let bytes: 4 | 16 | null = null;
    if (version === HeaderVersionV2) {
      bytes = 4;
    } else if (version === HeaderVersionV3) {
      const ipVersion = header.readUInt16LE(16);
      if (ipVersion === XdbIPv4Id) bytes = 4;
      else if (ipVersion === XdbIPv6Id) bytes = 16;
    }
    if (bytes == null) return null;

    const size = fs.fstatSync(fd).size;
    if (size <= HeaderInfoLength) return null;
    const buffer = Buffer.alloc(size);
    if (fs.readSync(fd, buffer, 0, size, 0) !== size) return null;
    return { bytes, buffer };
  } catch {
    return null;
  } finally {
    fs.closeSync(fd);
  }
}

const dbCache = new Map<string, GeoDatabases>();

function getDatabases(dataDir: string): GeoDatabases {
  const cached = dbCache.get(dataDir);
  if (cached) return cached;
  const dir = dataDir || defaultGeoDir();
  const dbs: GeoDatabases = {
    v4: loadXdb(join(dir, "ip2region_v4.xdb")),
    v6: loadXdb(join(dir, "ip2region_v6.xdb"))
  };
  dbCache.set(dataDir, dbs);
  return dbs;
}

function parseIpv4(input: string): Buffer | null {
  const parts = input.split(".");
  if (parts.length !== 4) return null;
  const out = Buffer.alloc(4);
  for (let i = 0; i < 4; i++) {
    const part = parts[i]!;
    if (!/^\d{1,3}$/.test(part)) return null;
    const value = Number(part);
    if (value > 255) return null;
    out[i] = value;
  }
  return out;
}

function parseIpv6Groups(part: string): number[] | null {
  if (part === "") return [];
  const groups = part.split(":");
  const nums: number[] = [];
  for (let i = 0; i < groups.length; i++) {
    const group = groups[i]!;
    if (group.includes(".")) {
      if (i !== groups.length - 1) return null;
      const v4 = parseIpv4(group);
      if (!v4) return null;
      nums.push(v4.readUInt16BE(0), v4.readUInt16BE(2));
      continue;
    }
    if (!/^[0-9a-fA-F]{1,4}$/.test(group)) return null;
    nums.push(parseInt(group, 16));
  }
  return nums;
}

function parseIpv6(input: string): Buffer | null {
  const doubleColon = input.indexOf("::");
  if (doubleColon !== -1 && input.indexOf("::", doubleColon + 1) !== -1) return null;

  let groups: number[];
  if (doubleColon === -1) {
    const all = parseIpv6Groups(input);
    if (!all || all.length !== 8) return null;
    groups = all;
  } else {
    const head = parseIpv6Groups(input.slice(0, doubleColon));
    const tail = parseIpv6Groups(input.slice(doubleColon + 2));
    if (!head || !tail) return null;
    const missing = 8 - head.length - tail.length;
    if (missing < 1) return null;
    groups = [...head, ...new Array<number>(missing).fill(0), ...tail];
  }

  const out = Buffer.alloc(16);
  for (let i = 0; i < 8; i++) out.writeUInt16BE(groups[i]!, i * 2);
  return out;
}

/** 解析 IPv4/IPv6 文本为字节；IPv4-mapped IPv6（::ffff:a.b.c.d）折叠为 4 字节 IPv4。 */
export function parseIpBytes(raw: string): Buffer | null {
  let ip = raw.trim().toLowerCase();
  if (!ip) return null;
  const zone = ip.indexOf("%");
  if (zone >= 0) ip = ip.slice(0, zone);
  if (ip.startsWith("[") && ip.endsWith("]")) ip = ip.slice(1, -1);
  if (!ip.includes(":")) return parseIpv4(ip);

  const bytes = parseIpv6(ip);
  if (!bytes) return null;
  const mapped =
    bytes.subarray(0, 10).every((b) => b === 0) && bytes[10] === 0xff && bytes[11] === 0xff;
  return mapped ? Buffer.from(bytes.subarray(12)) : bytes;
}

// IPv4 段索引里的起止地址按「反向字节序」存放（与旧版 Litten 索引兼容），逐字节从高位移位比较
function compareIpv4(ipBytes: Buffer, buff: Buffer, offset: number): number {
  let j = offset + 3;
  for (let i = 0; i < 4; i++, j--) {
    const a = ipBytes[i]! & 0xff;
    const b = buff[j]! & 0xff;
    if (a < b) return -1;
    if (a > b) return 1;
  }
  return 0;
}

function compareIpv6(ipBytes: Buffer, buff: Buffer, offset: number): number {
  return ipBytes.compare(buff, offset, offset + ipBytes.length);
}

function searchXdb(xdb: XdbFile, ipBytes: Buffer): string {
  if (ipBytes.length !== xdb.bytes) return "";
  const buff = xdb.buffer;
  const idx = ipBytes[0]! * VectorIndexCols * VectorIndexSize + ipBytes[1]! * VectorIndexSize;
  const sPtr = buff.readUInt32LE(HeaderInfoLength + idx);
  const ePtr = buff.readUInt32LE(HeaderInfoLength + idx + 4);
  if (sPtr === 0 || ePtr === 0) return "";

  const bytes = xdb.bytes;
  const indexSize = bytes === 4 ? IPv4IndexSize : IPv6IndexSize;
  const compare = bytes === 4 ? compareIpv4 : compareIpv6;
  const dBytes = bytes * 2;

  let l = 0;
  let h = Math.floor((ePtr - sPtr) / indexSize);
  while (l <= h) {
    const m = (l + h) >> 1;
    const p = sPtr + m * indexSize;
    if (compare(ipBytes, buff, p) < 0) {
      h = m - 1;
    } else if (compare(ipBytes, buff, p + bytes) > 0) {
      l = m + 1;
    } else {
      const dLen = buff.readUInt16LE(p + dBytes);
      const dPtr = buff.readUInt32LE(p + dBytes + 2);
      if (dLen === 0 || dPtr + dLen > buff.length) return "";
      return buff.toString("utf8", dPtr, dPtr + dLen);
    }
  }
  return "";
}

function cleanField(value: string | undefined): string {
  const text = (value ?? "").trim();
  if (text === "0" || text === "Reserved" || text === "内网IP") return "";
  return text;
}

/** 解析 ip2region 的 region 字符串：国家|省份|城市|ISP|国家代码，未知字段为 0。 */
export function parseRegion(region: string): GeoInfo {
  if (!region) return EMPTY_GEO;
  const parts = region.split("|");
  const country = cleanField(parts[0]);
  const province = cleanField(parts[1]);
  const city = cleanField(parts[2]);
  const isp = cleanField(parts[3]);
  if (!country && !province && !city && !isp) return EMPTY_GEO;
  return { country, province, city, isp };
}

export function createGeoService(dataDir: string): GeoService {
  return {
    lookup(ip: string): GeoInfo {
      const bytes = parseIpBytes(ip);
      if (!bytes) return EMPTY_GEO;
      const dbs = getDatabases(dataDir);
      const xdb = bytes.length === 4 ? dbs.v4 : dbs.v6;
      if (!xdb) return EMPTY_GEO;
      return parseRegion(searchXdb(xdb, bytes));
    }
  };
}
