import { describe, expect, it } from "vitest";
import { AppError } from "../src/core/response.js";
import { MAX_CATEGORY_SVG_LENGTH, sanitizeCategorySvg } from "../src/core/svg.js";

const VALID = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2L2 22h20z" fill="currentColor"/></svg>';

describe("分类 SVG 净化", () => {
  it("合法 SVG 通过并保持内容", () => {
    expect(sanitizeCategorySvg(VALID)).toBe(VALID);
  });

  it("移除事件属性与未知属性，保留白名单属性", () => {
    const dirty = '<svg viewBox="0 0 24 24" onload="alert(1)" style="color:red"><circle cx="12" cy="12" r="10" fill="#fff" onclick="evil()" data-x="1"/></svg>';
    const clean = sanitizeCategorySvg(dirty);
    expect(clean).toBe('<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#fff"/></svg>');
    expect(clean).not.toContain("alert");
    expect(clean).not.toContain("style");
  });

  it("拒绝脚本、foreignObject、javascript: 与 data:", () => {
    const dirtyList = [
      '<svg viewBox="0 0 24 24"><script>alert(1)</script></svg>',
      '<svg viewBox="0 0 24 24"><foreignObject><body xmlns="http://www.w3.org/1999/xhtml"><img src=x onerror=alert(1)></body></foreignObject></svg>',
      '<svg viewBox="0 0 24 24"><a href="javascript:alert(1)"><rect width="10" height="10"/></a></svg>',
      '<svg viewBox="0 0 24 24"><image href="data:image/svg+xml;base64,PHN2Zz4="/></svg>',
      '<svg viewBox="0 0 24 24"><path d="M0 0" fill="url(javascript:alert(1))"/></svg>'
    ];
    for (const svg of dirtyList) {
      expect(() => sanitizeCategorySvg(svg), svg).toThrow(AppError);
    }
  });

  it("拒绝非 SVG 根节点与嵌套内容", () => {
    expect(() => sanitizeCategorySvg("<div>hello</div>")).toThrow(AppError);
    expect(() => sanitizeCategorySvg("")).toThrow(AppError);
    expect(() => sanitizeCategorySvg('<svg viewBox="0 0 24 24"/>')).toThrow(AppError);
    expect(() => sanitizeCategorySvg("<svg viewBox='0 0 24 24'><path d='M0 0'></svg>")).toThrow(AppError);
    expect(() => sanitizeCategorySvg("<svg viewBox='0 0 24 24'><path d='M0 0'/>")).toThrow(AppError);
  });

  it("超长内容被拒绝", () => {
    const huge = `<svg viewBox="0 0 24 24"><rect width="${"1".repeat(MAX_CATEGORY_SVG_LENGTH)}" height="1"/></svg>`;
    expect(() => sanitizeCategorySvg(huge)).toThrow(/不能超过/);
  });

  it("支持渐变引用与本地 href，外部引用被丢弃", () => {
    const svg =
      '<svg viewBox="0 0 24 24"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f00" stop-opacity="1"/><stop offset="100%" stop-color="#00f"/></linearGradient></defs><path d="M0 0h10v10z" fill="url(#g1)"/><use href="#g1" xlink:href="https://evil.example/x.svg"/></svg>';
    const clean = sanitizeCategorySvg(svg);
    expect(clean).toContain('id="g1"');
    expect(clean).toContain('fill="url(#g1)"');
    expect(clean).toContain('href="#g1"');
    expect(clean).not.toContain("xlink:href");
    expect(clean).not.toContain("evil.example");
  });

  it("移除 XML 注释与处理指令", () => {
    const svg = '<?xml version="1.0"?><!-- comment --><svg viewBox="0 0 24 24"><path d="M0 0h10z"/></svg>';
    expect(sanitizeCategorySvg(svg)).toBe('<svg viewBox="0 0 24 24"><path d="M0 0h10z"/></svg>');
  });
});
