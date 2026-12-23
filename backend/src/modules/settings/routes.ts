import type { FastifyInstance } from "fastify";
import type { DB } from "../../db/client.js";
import type { AppContext } from "../../app-context.js";
import { ok } from "../../core/response.js";
import { validate } from "../../core/validate.js";
import { SITE_SETTINGS_KEY } from "../../db/seed.js";
import { createDefaultSiteSettings } from "../../shared/defaults.js";
import { siteSettingsSchema } from "../../shared/schema.js";
import { nowIso } from "../../shared/time.js";
import type { FooterLink, SiteSettings } from "../../shared/types.js";

function normalizeStoredSettings(raw: unknown): SiteSettings {
  const defaults = createDefaultSiteSettings();
  if (!raw || typeof raw !== "object") return defaults;
  const parsed = raw as Partial<SiteSettings>;
  const hero = (parsed.hero ?? {}) as Partial<SiteSettings["hero"]>;
  const footer = (parsed.footer ?? {}) as Partial<SiteSettings["footer"]>;
  const links: FooterLink[] = Array.isArray(footer.links)
    ? footer.links.filter(
        (item): item is FooterLink =>
          Boolean(item) && typeof item.label === "string" && typeof item.url === "string"
      )
    : [];
  return {
    name: typeof parsed.name === "string" && parsed.name ? parsed.name : defaults.name,
    subtitle: typeof parsed.subtitle === "string" ? parsed.subtitle : defaults.subtitle,
    iconUrl: typeof parsed.iconUrl === "string" ? parsed.iconUrl : defaults.iconUrl,
    hero: {
      titleTop: typeof hero.titleTop === "string" ? hero.titleTop : defaults.hero.titleTop,
      titleBottom: typeof hero.titleBottom === "string" ? hero.titleBottom : defaults.hero.titleBottom
    },
    aboutContent:
      typeof parsed.aboutContent === "string" ? parsed.aboutContent : defaults.aboutContent,
    footer: {
      description:
        typeof footer.description === "string" ? footer.description : defaults.footer.description,
      copyright: typeof footer.copyright === "string" ? footer.copyright : defaults.footer.copyright,
      links
    }
  };
}

export function getSiteSettings(db: DB): SiteSettings {
  const row = db.prepare("SELECT value FROM app_settings WHERE key = ?").get(SITE_SETTINGS_KEY) as
    | { value: string }
    | undefined;
  if (!row) return createDefaultSiteSettings();
  try {
    return normalizeStoredSettings(JSON.parse(row.value));
  } catch {
    return createDefaultSiteSettings();
  }
}

export function saveSiteSettings(db: DB, settings: SiteSettings): SiteSettings {
  db.prepare(
    `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
  ).run(SITE_SETTINGS_KEY, JSON.stringify(settings), nowIso());
  return getSiteSettings(db);
}

export function registerSettingsRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get("/api/site-settings", async () => ok(getSiteSettings(ctx.db)));

  app.get("/api/admin/site-settings", { preHandler: ctx.requireAdmin }, async () => {
    return ok(getSiteSettings(ctx.db));
  });

  app.put("/api/admin/site-settings", { preHandler: ctx.requireAdmin }, async (request) => {
    const input = validate(siteSettingsSchema, request.body);
    return ok(saveSiteSettings(ctx.db, input));
  });
}
