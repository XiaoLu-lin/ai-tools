import { AppError } from "./response.js";

export const MAX_CATEGORY_SVG_LENGTH = 20000;

const ALLOWED_TAGS = new Set([
  "svg",
  "g",
  "path",
  "circle",
  "ellipse",
  "rect",
  "line",
  "polyline",
  "polygon",
  "defs",
  "lineargradient",
  "radialgradient",
  "stop",
  "clippath",
  "mask",
  "use",
  "title",
  "desc"
]);

/** 允许出现在任意标签上的通用属性 */
const GLOBAL_ATTRS = new Set([
  "id",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-opacity",
  "opacity",
  "transform",
  "clip-path",
  "clip-rule",
  "mask",
  "color",
  "display",
  "visibility"
]);

const TAG_ATTRS: Record<string, string[]> = {
  svg: ["viewBox", "width", "height", "x", "y", "xmlns", "version", "preserveAspectRatio", "role", "aria-hidden", "focusable"],
  path: ["d", "pathLength"],
  rect: ["x", "y", "width", "height", "rx", "ry"],
  circle: ["cx", "cy", "r"],
  ellipse: ["cx", "cy", "rx", "ry"],
  line: ["x1", "y1", "x2", "y2"],
  polyline: ["points"],
  polygon: ["points"],
  lineargradient: ["x1", "y1", "x2", "y2", "gradientUnits", "gradientTransform", "spreadMethod", "href", "xlink:href"],
  radialgradient: ["cx", "cy", "r", "fx", "fy", "fr", "gradientUnits", "gradientTransform", "spreadMethod", "href", "xlink:href"],
  stop: ["offset", "stop-color", "stop-opacity"],
  clippath: ["clipPathUnits"],
  mask: ["maskUnits", "maskContentUnits", "x", "y", "width", "height"],
  use: ["href", "xlink:href", "x", "y", "width", "height"]
};

const LENGTH_ATTRS = new Set([
  "width",
  "height",
  "x",
  "y",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "x1",
  "y1",
  "x2",
  "y2",
  "fx",
  "fy",
  "fr",
  "offset",
  "stroke-width",
  "stroke-dashoffset",
  "stroke-miterlimit",
  "pathLength"
]);
const LENGTH_VALUE = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:px|%|em|rem|pt)?$/;

const OPACITY_ATTRS = new Set(["opacity", "fill-opacity", "stroke-opacity", "stop-opacity"]);
const OPACITY_VALUE = /^(?:0|1|0?\.\d+)$/;

const KEYWORD_ATTRS: Record<string, RegExp> = {
  "stroke-linecap": /^(butt|round|square)$/,
  "stroke-linejoin": /^(miter|round|bevel|arcs|miter-clip)$/,
  "fill-rule": /^(nonzero|evenodd)$/,
  "clip-rule": /^(nonzero|evenodd)$/,
  gradientUnits: /^(userSpaceOnUse|objectBoundingBox)$/,
  clipPathUnits: /^(userSpaceOnUse|objectBoundingBox)$/,
  maskUnits: /^(userSpaceOnUse|objectBoundingBox)$/,
  maskContentUnits: /^(userSpaceOnUse|objectBoundingBox)$/,
  spreadMethod: /^(pad|reflect|repeat)$/,
  display: /^(inline|block|none)$/,
  visibility: /^(visible|hidden|collapse)$/,
  focusable: /^(true|false)$/,
  "aria-hidden": /^(true|false)$/,
  role: /^(img|presentation|graphics-symbol)$/
};

const COLOR_ATTRS = new Set(["fill", "stroke", "stop-color", "color"]);
const COLOR_VALUE = /^(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]{3,20}|rgba?\(\s*[\d.,%\s]+\))$/;
const URL_PAINT_VALUE = /^url\(#[A-Za-z_][\w-]*\)(?:\s+(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]{3,20}))?$/;
const URL_REF_VALUE = /^url\(#[A-Za-z_][\w-]*\)$/;
const LOCAL_HREF_VALUE = /^#[A-Za-z_][\w-]*$/;

const FORBIDDEN_PATTERN = /<\s*script|<\s*style|<\s*foreignobject|<\s*iframe|<\s*object|<\s*embed|javascript:|vbscript:|data:|expression\s*\(|@import|<!entity|<!doctype/i;

interface ParsedAttr {
  name: string;
  value: string;
}

function isValidAttrValue(name: string, rawValue: string): boolean {
  const value = rawValue.trim();
  if (!value) return false;
  if (FORBIDDEN_PATTERN.test(value)) return false;
  if (value.includes("<") || value.includes(">")) return false;

  if (name === "xlink:href" || name === "href") return LOCAL_HREF_VALUE.test(value);
  if (name === "id") return /^[A-Za-z_][\w-]*$/.test(value);
  if (name === "xmlns") return value === "http://www.w3.org/2000/svg";
  if (name === "version") return /^[\d.]+$/.test(value);
  if (name === "viewBox") return /^[-\d.,\s]+$/.test(value);
  if (name === "preserveAspectRatio") return /^[a-zA-Z\s]+$/.test(value);
  if (name === "d") return /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,+\-\s]*$/.test(value);
  if (name === "points") return /^[-\d.,\s]+$/.test(value);
  if (name === "transform" || name === "gradientTransform") {
    return /^[\s,]*((matrix|translate|scale|rotate|skewX|skewY)\([-\d.,\s]+\)[\s,]*)+$/.test(value);
  }
  if (name === "stroke-dasharray") return /^[-\d.,\s]+$/.test(value) || value === "none";
  if (name === "clip-path" || name === "mask") return URL_REF_VALUE.test(value) || value === "none";
  if (COLOR_ATTRS.has(name)) {
    return (
      COLOR_VALUE.test(value) ||
      URL_PAINT_VALUE.test(value) ||
      value === "none" ||
      value === "currentColor" ||
      value === "transparent"
    );
  }
  if (OPACITY_ATTRS.has(name)) return OPACITY_VALUE.test(value);
  if (LENGTH_ATTRS.has(name)) return LENGTH_VALUE.test(value);
  const keyword = KEYWORD_ATTRS[name];
  if (keyword) return keyword.test(value);
  return false;
}

function parseAttributes(source: string): ParsedAttr[] | null {
  const attrs: ParsedAttr[] = [];
  const pattern = /([A-Za-z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let matched: RegExpExecArray | null;
  let consumed = "";
  while ((matched = pattern.exec(source)) !== null) {
    consumed += matched[0];
    attrs.push({ name: matched[1]!, value: matched[2] ?? matched[3] ?? "" });
  }
  const normalize = (value: string) => value.replace(/[\s/]+/g, "");
  if (normalize(source) !== normalize(consumed)) {
    // 存在无法解析的属性片段（无引号值、布尔属性等），保守起见视为非法
    return null;
  }
  return attrs;
}

function escapeAttrValue(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * 净化分类 SVG 图标：仅保留白名单标签与属性，去掉事件、脚本与外部引用。
 * 返回规范化后的 `<svg ...>...</svg>` 字符串；不合法时抛出 AppError(400)。
 */
export function sanitizeCategorySvg(input: string): string {
  const invalid = () => new AppError(400, "SVG 图标不合法或包含不安全内容，请检查后重试");
  const source = input.trim();

  if (!source) throw invalid();
  if (source.length > MAX_CATEGORY_SVG_LENGTH) {
    throw new AppError(400, `SVG 图标不能超过 ${MAX_CATEGORY_SVG_LENGTH} 个字符`);
  }
  if (FORBIDDEN_PATTERN.test(source)) throw invalid();

  const cleaned = source.replace(/<!--[\s\S]*?-->/g, "").trim();
  const head = cleaned.replace(/^(?:\s|<\?[\s\S]*?\?>)*/, "");
  if (!/^<svg[\s>]/i.test(head) || !/<\/svg>$/i.test(cleaned)) throw invalid();

  const stack: string[] = [];
  let sawRoot = false;
  let output = "";
  const tokenPattern = /<\?[\s\S]*?\?>|<![^>]*>|<\/?[^>]+>|[^<]+/g;
  let token: RegExpExecArray | null;

  while ((token = tokenPattern.exec(cleaned)) !== null) {
    const piece = token[0];

    if (!piece.startsWith("<")) {
      if (stack.length === 0) {
        if (piece.trim()) throw invalid();
        continue;
      }
      if (/<\s*script|javascript:/i.test(piece)) throw invalid();
      output += piece;
      continue;
    }
    if (piece.startsWith("<?") || piece.startsWith("<!")) continue;

    const closeMatch = /^<\s*\/\s*([A-Za-z][\w:-]*)\s*>$/.exec(piece);
    if (closeMatch) {
      const tag = closeMatch[1]!.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) continue;
      const top = stack.pop();
      if (top !== tag) throw invalid();
      output += `</${tag}>`;
      continue;
    }

    const openMatch = /^<\s*([A-Za-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)\s*>$/.exec(piece);
    if (!openMatch) throw invalid();
    const tag = openMatch[1]!.toLowerCase();
    const rawAttrs = openMatch[2] ?? "";
    const selfClosing = openMatch[3] === "/";
    if (!ALLOWED_TAGS.has(tag)) continue;

    if (!sawRoot) {
      if (tag !== "svg") throw invalid();
      sawRoot = true;
    }
    if (selfClosing && tag === "svg") throw invalid();

    const parsed = parseAttributes(rawAttrs);
    if (parsed === null) throw invalid();
    const allowedForTag = new Set([...(TAG_ATTRS[tag] ?? []), ...GLOBAL_ATTRS]);
    const seen = new Set<string>();
    let attrsOut = "";
    for (const attr of parsed) {
      if (!allowedForTag.has(attr.name)) continue;
      if (seen.has(attr.name)) continue;
      if (!isValidAttrValue(attr.name, attr.value)) continue;
      seen.add(attr.name);
      attrsOut += ` ${attr.name}="${escapeAttrValue(attr.value.trim())}"`;
    }
    output += `<${tag}${attrsOut}${selfClosing ? "/>" : ">"}`;
    if (!selfClosing) stack.push(tag);
  }

  if (!sawRoot || stack.length !== 0) throw invalid();
  const result = output.trim();
  if (!/^<svg[\s>]/.test(result) || !/<\/svg>$/.test(result)) throw invalid();
  return result;
}
