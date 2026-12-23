import type { DB } from "../../db/client.js";
import { AppError } from "../../core/response.js";
import { categoryExists } from "../categories/repo.js";
import { createId } from "../../shared/ids.js";
import type { ToolInput } from "../../shared/schema.js";
import { nowIso } from "../../shared/time.js";
import type { Tool } from "../../shared/types.js";
import {
  countAllTools,
  deleteTool,
  getRelatedTools,
  getToolById,
  insertTool,
  listTools,
  updateTool,
  type ToolListFilter
} from "./repo.js";
import { countPublicCategories } from "../categories/service.js";

export interface ToolsPage {
  items: Tool[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
  stats: { tools: number; categories: number };
}

export function listToolsPage(db: DB, filter: ToolListFilter): ToolsPage {
  const { items, total } = listTools(db, filter);
  return {
    items,
    total,
    page: filter.page,
    limit: filter.limit,
    hasMore: filter.page * filter.limit < total,
    stats: { tools: countAllTools(db), categories: countPublicCategories(db) }
  };
}

export function getToolDetail(db: DB, id: string): { tool: Tool; related: Tool[] } {
  const tool = getToolById(db, id);
  if (!tool) throw new AppError(404, "工具不存在或已下架");
  return { tool, related: getRelatedTools(db, tool.category, tool.id, 4) };
}

function assertCategoryExists(db: DB, category: string): void {
  if (!categoryExists(db, category)) {
    throw new AppError(400, "所选分类不存在，请刷新后重试");
  }
}

export function createTool(db: DB, input: ToolInput, now: string = nowIso()): Tool {
  assertCategoryExists(db, input.category);
  const tool: Tool = {
    id: createId(),
    name: input.name,
    description: input.description,
    url: input.url,
    demoUrl: input.demoUrl,
    image: input.image,
    category: input.category,
    tags: input.tags,
    githubLanguage: input.githubLanguage,
    githubLicense: input.githubLicense,
    featured: input.featured,
    content: input.content,
    createdAt: now,
    updatedAt: now
  };
  insertTool(db, tool);
  return tool;
}

export function updateToolById(db: DB, id: string, input: ToolInput, now: string = nowIso()): Tool {
  const existing = getToolById(db, id);
  if (!existing) throw new AppError(404, "工具不存在或已删除");
  assertCategoryExists(db, input.category);
  const tool: Tool = {
    ...existing,
    name: input.name,
    description: input.description,
    url: input.url,
    demoUrl: input.demoUrl,
    image: input.image,
    category: input.category,
    tags: input.tags,
    githubLanguage: input.githubLanguage,
    githubLicense: input.githubLicense,
    featured: input.featured,
    content: input.content,
    updatedAt: now
  };
  updateTool(db, tool);
  return tool;
}

export function deleteToolById(db: DB, id: string): void {
  if (!deleteTool(db, id)) {
    throw new AppError(404, "工具不存在或已删除");
  }
}
