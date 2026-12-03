import { Notice, PluginSettingTab, Setting, type App, type TextComponent } from "obsidian";
import type AttachmentFollower from "./main";
import { attachmentFolder, DEFAULT_RULE, validRule } from "./paths";

export class AttachmentSettings extends PluginSettingTab {
  constructor(app: App, private readonly follower: AttachmentFollower) {
    super(app, follower);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    const draft = { ...this.follower.rule };
    let input: TextComponent;
    const preview = containerEl.createDiv({ attr: { "aria-live": "polite" } });
    const updatePreview = () => {
      if (!validRule(draft)) {
        preview.setText(draft.base === "note"
          ? "End the template with a folder name containing {note}, for example images/{note}."
          : "End the template with {notePath}, for example attachments/{notePath}.");
        return;
      }
      const note = this.app.workspace.getActiveFile();
      try {
        preview.setText(attachmentFolder(note?.extension === "md" ? note.path : "Projects/Meeting notes.md", draft) + "/");
      } catch (error) {
        preview.setText(String(error));
      }
    };
    new Setting(containerEl)
      .setName("Base folder")
      .addDropdown((dropdown) => dropdown
        .addOption("note", "Note's folder")
        .addOption("vault", "Vault root")
        .setValue(draft.base)
        .onChange((value) => {
          draft.base = value === "vault" ? "vault" : "note";
          draft.template = draft.base === "note" ? DEFAULT_RULE.template : "attachments/{notePath}";
          input.setValue(draft.template);
          updatePreview();
        }));
    new Setting(containerEl)
      .setName("Attachment folder template")
      .setDesc("Use forward slashes for subfolders.")
      .addText((text) => {
        input = text.setValue(draft.template).onChange((value) => {
          draft.template = value.trim();
          updatePreview();
        });
      });
    new Setting(containerEl)
      .setName("Save folder rule")
      .setDesc("Previously managed folders keep their original rule.")
      .addButton((button) => button.setButtonText("Save").setCta().onClick(async () => {
        if (!validRule(draft)) {
          new Notice("Attachment Follower: Enter a valid folder template.");
          return;
        }
        button.setDisabled(true);
        try {
          await this.follower.setRule({ ...draft });
          new Notice("Attachment Follower: Folder rule saved.");
        } catch (error) {
          new Notice(`Attachment Follower: Could not save the folder rule. ${String(error)}`);
        } finally {
          button.setDisabled(false);
        }
      }));
    containerEl.appendChild(preview);
    updatePreview();
  }
}
