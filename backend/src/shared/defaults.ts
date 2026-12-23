import type { SiteSettings } from "./types.js";

export const DEFAULT_ABOUT_CONTENT = `# 关于本站

这里是一个轻量的工具导航站，用来收集和整理日常开发、创作中真正好用的工具与资源。

## 收录原则

- 优先收录稳定、可长期访问的服务；
- 尽量提供清晰准确的简介与标签，方便按分类和关键词查找；
- 定期清理失效或不再维护的条目。

## 内容说明

站点内容由管理员人工整理维护，如果你发现链接失效或信息有误，欢迎通过页面底部的方式反馈。
`;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  name: "AI 工具导航",
  subtitle: "收录好用、值得推荐的 AI 工具与开发资源",
  iconUrl: "",
  hero: {
    titleTop: "发现好用的",
    titleBottom: "AI 工具"
  },
  aboutContent: DEFAULT_ABOUT_CONTENT,
  footer: {
    description: "一个轻量的工具导航站，持续收录优质工具与文章。",
    copyright: "© AI 工具导航",
    links: []
  }
};

export function createDefaultSiteSettings(): SiteSettings {
  return structuredClone(DEFAULT_SITE_SETTINGS);
}
