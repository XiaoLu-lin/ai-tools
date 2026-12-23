/** 后台可为分类选择的 Lucide 图标白名单（前后端保持一致）。 */
export const CATEGORY_ICON_NAMES = [
  "tags", "folder", "code", "terminal", "server", "database", "globe", "cloud",
  "link", "book-open", "file-text", "newspaper", "rss", "mail", "message-circle", "send",
  "shield", "lock", "key", "search", "settings", "wrench", "cpu", "bot", "image", "camera",
  "video", "music", "palette", "layout-grid", "chart-no-axes-combined", "graduation-cap",
  "house", "star", "heart", "bookmark", "flag", "pin", "tag", "lightbulb", "plus", "minus", "check", "x",
  "refresh-cw", "download", "upload", "external-link", "braces", "brackets", "code-xml", "git-branch",
  "git-commit-horizontal", "git-pull-request", "bug", "workflow", "network", "wifi", "router", "cable",
  "hard-drive", "monitor", "smartphone", "tablet", "laptop", "keyboard", "mouse", "printer", "scan", "qr-code",
  "clipboard-list", "list-checks", "notebook-pen", "notebook-tabs", "files", "file-code", "file-json", "file-archive",
  "file-spreadsheet", "file-search", "folder-open", "github", "gitlab", "library", "square-pen", "languages",
  "user-round", "users", "audio-lines", "headphones", "mic", "film", "clapperboard", "radio", "podcast", "youtube",
  "calendar", "calendar-days", "clock", "timer", "alarm-clock", "bell", "bell-ring", "contact", "chart-bar",
  "chart-pie", "chart-line", "table", "circle-dollar-sign", "credit-card", "wallet", "shopping-cart", "briefcase",
  "building-2", "store", "map", "map-pin", "compass", "plane", "rocket", "sparkles", "zap", "brain-circuit",
  "flask-conical", "gamepad-2", "puzzle", "component", "package"
] as const;

export type CategoryIconName = (typeof CATEGORY_ICON_NAMES)[number];

export const CATEGORY_ICON_NAME_SET: ReadonlySet<string> = new Set(CATEGORY_ICON_NAMES);
