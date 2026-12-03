import { Notice, Plugin, TFile, TFolder } from "obsidian";
import { anchorInsertion, attachmentEditor } from "./editor";
import { attachmentFolder, attachmentName, DEFAULT_RULE, validRule, within, type FolderRule } from "./paths";
import { AttachmentSettings } from "./settings";

interface ManagedFolder {
  note: string;
  path: string;
  rule: FolderRule;
}

const noteExtension = /\.(?:md|canvas|base)$/iu;
const embeddable = /\.(?:avif|bmp|gif|jpeg|jpg|png|svg|webp|flac|m4a|mp3|ogg|wav|webm|mp4|mov|ogv|pdf)$/iu;

export default class AttachmentFollower extends Plugin {
  rule: FolderRule = DEFAULT_RULE;
  private managed: ManagedFolder[] = [];
  private queue = Promise.resolve();
  private enabled = false;

  async onload(): Promise<void> {
    const data = await this.loadData() as { rule?: FolderRule; managed?: ManagedFolder[] } | null;
    if (data?.rule && validRule(data.rule)) this.rule = data.rule;
    if (Array.isArray(data?.managed)) {
      this.managed = data.managed.filter((entry) => typeof entry?.note === "string"
        && typeof entry.path === "string" && entry.rule && validRule(entry.rule));
    }
    this.enabled = true;
    this.addSettingTab(new AttachmentSettings(this.app, this));
    this.registerEditorExtension(attachmentEditor);
    this.registerEvent(this.app.workspace.on("editor-paste", (event, _editor, info) => {
      if (event.defaultPrevented || event.clipboardData?.getData("text/plain")) return;
      if (this.receive(event, event.clipboardData, info.file)) event.preventDefault();
    }));
    this.registerEvent(this.app.workspace.on("editor-drop", (event, _editor, info) => {
      if (event.defaultPrevented) return;
      if (Array.from(event.dataTransfer?.items ?? []).some((item) => item.webkitGetAsEntry?.()?.isDirectory)) return;
      if (this.receive(event, event.dataTransfer, info.file, event)) event.preventDefault();
    }));
    this.registerEvent(this.app.vault.on("rename", (file, oldPath) => {
      const newPath = file.path;
      if (file instanceof TFolder || /\.md$/iu.test(oldPath) || /\.md$/iu.test(newPath)) {
        void this.enqueue(() => this.followRename(oldPath, newPath, file instanceof TFolder));
      }
    }));
    this.registerEvent(this.app.vault.on("delete", (file) => {
      const path = file.path;
      void this.enqueue(async () => {
        const remaining = this.managed.filter((entry) => !within(entry.note, path) && !within(entry.path, path));
        if (remaining.length !== this.managed.length) {
          this.managed = remaining;
          await this.persist();
        }
      });
    }));
    this.addCommand({
      id: "adopt-attachment-folder",
      name: "Manage the current note's existing attachment folder",
      editorCheckCallback: (checking, _editor, info) => {
        const note = info.file;
        if (!note || note.extension !== "md") return false;
        if (!checking) void this.enqueue(() => this.adopt(note));
        return true;
      },
    });
  }

  onunload(): void {
    this.enabled = false;
  }

  /** Persist a validated attachment directory setting. */
  async setRule(rule: FolderRule): Promise<void> {
    const operation = this.queue.then(async () => {
      const previous = this.rule;
      this.rule = rule;
      try {
        await this.persist();
      } catch (error) {
        this.rule = previous;
        throw error;
      }
    });
    this.queue = operation.catch(() => {});
    await operation;
  }

  private persist(): Promise<void> {
    return this.saveData({ rule: this.rule, managed: this.managed });
  }

  private enqueue(work: () => Promise<void>): Promise<void> {
    // Serialize writes and moves so two drops cannot allocate the same file name.
    this.queue = this.queue.then(async () => {
      if (this.enabled) await work();
    }).catch((error: unknown) => this.report(error));
    return this.queue;
  }

  private report(error: unknown): void {
    new Notice(`Attachment Follower: ${error instanceof Error ? error.message : String(error)}`);
  }

  private receive(event: ClipboardEvent | DragEvent, data: DataTransfer | null, note: TFile | null, drop?: DragEvent): boolean {
    if (!note || note.extension !== "md") return false;
    const files = Array.from(data?.files ?? []);
    if (!files.length || files.some((file) => noteExtension.test(file.name))) return false;
    const insert = anchorInsertion(event, note, drop);
    if (!insert) return false;
    const rule = this.rule;
    void this.enqueue(async () => {
      const saved: TFile[] = [];
      try {
        const notePath = note.path;
        if (this.app.vault.getFileByPath(notePath) !== note) return;
        const path = attachmentFolder(notePath, rule);
        this.checkOwner(path, notePath);
        const created = await this.ensureFolder(path);
        if (created && !this.managed.some((entry) => entry.path === path)) {
          this.managed.push({ note: notePath, path, rule });
          await this.persist();
        }
        for (const file of files) {
          try {
            const bytes = await file.arrayBuffer();
            if (!this.enabled) break;
            const destination = await this.availablePath(path, attachmentName(file.name));
            saved.push(await this.app.vault.createBinary(destination, bytes));
          } catch (error) {
            this.report(new Error(`Could not save ${file.name}. ${String(error)}`));
          }
        }
      } finally {
        const links = saved.map((file) => {
          const link = this.app.fileManager.generateMarkdownLink(file, note.path);
          return embeddable.test(file.name) && !link.startsWith("!") ? "!" + link : link;
        });
        if (!insert(links.join("\n")) && saved.length) {
          this.report(new Error("Attachments were saved. The original editor is closed or showing another note."));
        }
      }
    });
    return true;
  }

  private async availablePath(folder: string, name: string): Promise<string> {
    const dot = name.lastIndexOf(".");
    const stem = dot > 0 ? name.slice(0, dot) : name;
    const extension = dot > 0 ? name.slice(dot) : "";
    let path = `${folder}/${name}`;
    for (let suffix = 1; await this.app.vault.adapter.exists(path); suffix++) {
      path = `${folder}/${stem} ${suffix}${extension}`;
    }
    return path;
  }

  private async ensureFolder(path: string): Promise<boolean> {
    if (!path || this.app.vault.getFolderByPath(path)) return false;
    await this.ensureFolder(path.slice(0, Math.max(0, path.lastIndexOf("/"))));
    try {
      await this.app.vault.createFolder(path);
      return true;
    } catch (error) {
      if (!this.app.vault.getFolderByPath(path)) throw error;
      return false;
    }
  }

  private checkOwner(path: string, note: string): void {
    if (this.managed.some((entry) => entry.note !== note && entry.path.toLowerCase() === path.toLowerCase())) {
      throw new Error(`The attachment folder belongs to another note: ${path}`);
    }
  }

  private async adopt(note: TFile): Promise<void> {
    const path = attachmentFolder(note.path, this.rule);
    this.checkOwner(path, note.path);
    if (!this.app.vault.getFolderByPath(path)) throw new Error(`Folder does not exist: ${path}`);
    if (!this.managed.some((entry) => entry.path === path)) {
      this.managed.push({ note: note.path, path, rule: this.rule });
      await this.persist();
    }
    new Notice(`Attachment Follower will move this folder with the note: ${path}`);
  }

  private async followRename(oldPath: string, newPath: string, isFolder: boolean): Promise<void> {
    let changed = false;
    for (const entry of this.managed) {
      if (isFolder && within(entry.path, oldPath)) {
        entry.path = newPath + entry.path.slice(oldPath.length);
        changed = true;
      }
      if (isFolder ? !within(entry.note, oldPath) : entry.note !== oldPath) continue;
      entry.note = newPath + entry.note.slice(oldPath.length);
      changed = true;
      if (!/\.md$/iu.test(entry.note)) continue;
      try {
        await this.moveFolder(entry);
      } catch (error) {
        this.report(error);
      }
    }
    if (changed) await this.persist();
  }

  private async moveFolder(entry: ManagedFolder): Promise<void> {
    const destination = attachmentFolder(entry.note, entry.rule);
    const folder = this.app.vault.getFolderByPath(entry.path);
    if (!folder || destination === entry.path) return;
    if (within(destination, entry.path) || within(entry.note, entry.path)) {
      throw new Error(`Could not move a folder into itself or move the note with its attachments: ${entry.path}`);
    }
    const children = [...folder.children];
    for (const child of children) {
      if (child instanceof TFolder) children.push(...child.children);
      if (child instanceof TFile && noteExtension.test(child.name)) {
        throw new Error(`The attachment folder contains a note, canvas, or base: ${entry.path}`);
      }
    }
    this.checkOwner(destination, entry.note);
    const existing = this.app.vault.getAbstractFileByPath(destination);
    if (existing && existing !== folder) throw new Error(`Destination already exists: ${destination}`);
    await this.ensureFolder(destination.slice(0, Math.max(0, destination.lastIndexOf("/"))));
    await this.app.fileManager.renameFile(folder, destination);
    entry.path = destination;
  }
}
