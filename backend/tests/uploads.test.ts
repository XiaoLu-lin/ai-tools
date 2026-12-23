import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { detectImageType } from "../src/modules/uploads/image-type.js";
import { adminInject, createTestContext, login, type TestContext } from "./helpers.js";

let ctx: TestContext;
let cookie: string;

beforeEach(async () => {
  ctx = await createTestContext();
  cookie = await login(ctx.app);
});

afterEach(async () => {
  await ctx.close();
});

const PNG_BYTES = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from("fake-png-body-for-test")
]);

function multipartBody(filename: string, contentType: string, content: Buffer): { body: Buffer; headers: Record<string, string> } {
  const boundary = "----aitoolsTestBoundary7MA4YWxkTrZu0gW";
  const head = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${contentType}\r\n\r\n`
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
  return {
    body: Buffer.concat([head, content, tail]),
    headers: { "content-type": `multipart/form-data; boundary=${boundary}` }
  };
}

async function upload(content: Buffer, filename = "photo.png", contentType = "image/png") {
  const { body, headers } = multipartBody(filename, contentType, content);
  const res = await adminInject(ctx, cookie, { method: "POST", url: "/api/admin/uploads", payload: body, headers });
  return { res, body: res.json() };
}

describe("图片上传", () => {
  it("上传 PNG 成功，落盘路径与返回 URL 一致，并可通过 /uploads 访问", async () => {
    const { body } = await upload(PNG_BYTES);
    expect(body.success).toBe(true);
    expect(body.data.url).toMatch(/^\/uploads\/\d{4}\/\d{2}\/[0-9a-f]{16}\.png$/);
    expect(body.data.size).toBe(PNG_BYTES.length);

    const relative = body.data.url.replace(/^\/uploads\//, "");
    const diskPath = join(ctx.uploadDir, relative);
    expect(existsSync(diskPath)).toBe(true);
    expect(readFileSync(diskPath).equals(PNG_BYTES)).toBe(true);

    const fetched = await ctx.app.inject({ method: "GET", url: body.data.url });
    expect(fetched.statusCode).toBe(200);
    expect(fetched.headers["content-type"]).toContain("image/png");
    expect(fetched.rawPayload.equals(PNG_BYTES)).toBe(true);
  });

  it("按魔数识别 JPEG/GIF/WebP/ICO，忽略扩展名伪装", async () => {
    const samples: [Buffer, string][] = [
      [Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]), "jpg"],
      [Buffer.from("GIF89a-rest", "ascii"), "gif"],
      [Buffer.concat([Buffer.from("RIFF"), Buffer.from([0, 0, 0, 0]), Buffer.from("WEBPdata")]), "webp"],
      [Buffer.from([0, 0, 1, 0, 1, 0, 0, 0]), "ico"]
    ];
    for (const [bytes, ext] of samples) {
      const { body } = await upload(bytes, "fake.txt", "text/plain");
      expect(body.success, ext).toBe(true);
      expect(body.data.url.endsWith(`.${ext}`), ext).toBe(true);
    }
  });

  it("拒绝非图片、SVG 与伪装成图片的文本", async () => {
    const text = await upload(Buffer.from("hello world"), "a.png", "image/png");
    expect(text.body).toMatchObject({ success: false, statusCode: 400 });
    expect(text.body.alertMsg).toContain("仅支持");

    const svg = await upload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), "a.svg", "image/svg+xml");
    expect(svg.body.success).toBe(false);

    const html = await upload(Buffer.from("<!doctype html><html></html>"), "a.jpg", "image/jpeg");
    expect(html.body.success).toBe(false);
  });

  it("超过大小限制返回 413", async () => {
    const big = Buffer.concat([PNG_BYTES, Buffer.alloc(2 * 1024 * 1024 + 10)]);
    const { body } = await upload(big);
    expect(body.success).toBe(false);
    expect(body.statusCode).toBe(413);
    expect(body.alertMsg).toContain("2MB");
  });

  it("未登录上传返回 401", async () => {
    const { body: _unused, headers } = multipartBody("a.png", "image/png", PNG_BYTES);
    void _unused;
    const res = await ctx.app.inject({
      method: "POST",
      url: "/api/admin/uploads",
      payload: PNG_BYTES,
      headers
    });
    expect(res.statusCode).toBe(401);
  });

  it("detectImageType 单元测试", () => {
    expect(detectImageType(Buffer.from("plain"))).toBeNull();
    expect(detectImageType(PNG_BYTES)).toEqual({ ext: "png", mime: "image/png" });
  });
});
