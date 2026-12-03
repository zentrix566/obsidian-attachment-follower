import { Notice, PluginSettingTab, Setting, type App, type SettingDefinitionRender, type TextComponent } from "obsidian";
import type AttachmentFollower from "./main";
import { attachmentFolder, DEFAULT_RULE, validRule } from "./paths";

export class AttachmentSettings extends PluginSettingTab {
  constructor(app: App, private readonly follower: AttachmentFollower) {
    super(app, follower);
  }

  override getSettingDefinitions() {
    const draft = { ...this.follower.rule };
    let input: TextComponent | undefined;
    let preview: HTMLElement | undefined;
    const updatePreview = () => {
      if (!preview) return;
      if (!validRule(draft)) {
        preview.setText(draft.base === "note"
          ? "End the template with a folder name containing {note}, for example images/{note}."
          : "End the template with {notePath}, for example attachments/{notePath}.");
        return;
      }
      const note = this.app.workspace.getActiveFile();
      try {
        const path = note?.extension === "md" ? note.path : "Projects/Meeting notes.md";
        preview.setText(attachmentFolder(path, draft) + "/");
      } catch (error) {
        preview.setText(String(error));
      }
    };

    return [
      {
        name: "Base folder",
        desc: "Choose whether attachment folders are relative to the note or to the vault root.",
        render: (setting: Setting) => {
          setting.addDropdown((dropdown) => dropdown
            .addOption("note", "Note's folder")
            .addOption("vault", "Vault root")
            .setValue(draft.base)
            .onChange((value) => {
              draft.base = value === "vault" ? "vault" : "note";
              draft.template = draft.base === "note" ? DEFAULT_RULE.template : "attachments/{notePath}";
              input?.setValue(draft.template);
              updatePreview();
            }));
        },
      },
      {
        name: "Attachment folder template",
        desc: "Use forward slashes for subfolders.",
        render: (setting: Setting) => {
          preview = setting.descEl.createDiv({ attr: { "aria-live": "polite" } });
          setting.addText((text) => {
            input = text.setValue(draft.template).onChange((value) => {
              draft.template = value.trim();
              updatePreview();
            });
          });
          updatePreview();
        },
      },
      {
        name: "Save folder rule",
        desc: "Previously managed folders keep their original rule.",
        render: (setting: Setting) => {
          setting.addButton((button) => button.setButtonText("Save").setCta().onClick(async () => {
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
        },
      },
    ] satisfies SettingDefinitionRender[];
  }

  override display(): void {
    // Obsidian versions before 1.13 render the same rows through display().
    this.containerEl.empty();
    for (const { name, desc, render } of this.getSettingDefinitions()) {
      render(new Setting(this.containerEl).setName(name).setDesc(desc));
    }
  }
}
