import { normalizePath } from "obsidian";

export interface FolderRule {
  base: "note" | "vault";
  template: string;
}

export const DEFAULT_RULE: FolderRule = { base: "note", template: "images/{note}" };

const invalidCharacters = /[<>:"\\|?*\p{Cc}]/u;
const reservedName = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu;

function validSegment(segment: string): boolean {
  return Boolean(segment) && segment === segment.trim() && !segment.startsWith(".")
    && !segment.endsWith(".") && !invalidCharacters.test(segment) && !reservedName.test(segment);
}

/** Check a template before it can be used to write inside the vault. */
export function validRule(rule: FolderRule): boolean {
  if ((rule.base !== "note" && rule.base !== "vault") || typeof rule.template !== "string") return false;
  const parts = rule.template.split("/");
  const last = parts.pop() ?? "";
  if (!parts.every((part) => validSegment(part) && !/[{}]/u.test(part))) return false;
  if (rule.base === "vault") return last === "{notePath}";
  const literal = last.replace("{note}", "Note");
  return last.includes("{note}") && validSegment(literal) && !/[{}]/u.test(literal);
}

/** Render the attachment directory for a vault-relative Markdown note path. */
export function attachmentFolder(notePath: string, rule: FolderRule): string {
  const slash = notePath.lastIndexOf("/") + 1;
  const noteName = notePath.slice(slash, -3);
  const location = rule.base === "vault"
    ? rule.template.replace("{notePath}", () => notePath.slice(0, -3))
    : notePath.slice(0, slash) + rule.template.replace("{note}", () => noteName);
  if (!location.split("/").every(validSegment) || within(notePath, location)) {
    throw new Error("The attachment folder is invalid for this note.");
  }
  return normalizePath(location);
}

/** Match a vault path or its descendants. */
export function within(path: string, parent: string): boolean {
  return path === parent || path.startsWith(parent + "/");
}

/** Convert an incoming file name to a vault-safe attachment name. */
export function attachmentName(name: string): string {
  const basename = name.split(/[/\\]/u).pop() ?? "";
  const safe = basename.replace(/[<>:"|?*#^[\]\p{Cc}]/gu, "_")
    .trim().replace(/^\.+|[. ]+$/gu, "") || "Attachment";
  return reservedName.test(safe) ? "_" + safe : safe;
}
