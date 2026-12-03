import { EditorView, ViewPlugin, type ViewUpdate } from "@codemirror/view";
import { editorInfoField, type TFile } from "obsidian";

interface PendingInsertion {
  note: TFile;
  from: number;
  to: number;
  selectedText: string;
}

class AttachmentEditor {
  private readonly pending = new Set<PendingInsertion>();

  constructor(private readonly view: EditorView) {}

  update(update: ViewUpdate): void {
    if (!update.docChanged) return;
    for (const range of this.pending) {
      range.from = update.changes.mapPos(range.from, 1);
      range.to = Math.max(range.from, update.changes.mapPos(range.to, -1));
    }
  }

  destroy(): void {
    this.pending.clear();
  }

  anchor(note: TFile, from: number, to: number): (text: string) => boolean {
    const range = { note, from, to, selectedText: this.view.state.sliceDoc(from, to) };
    this.pending.add(range);
    return (text) => {
      if (!this.pending.delete(range) || !text
        || this.view.state.field(editorInfoField, false)?.file !== range.note) return false;

      // Preserve edits made to a selection while the incoming files were being saved.
      const end = this.view.state.sliceDoc(range.from, range.to) === range.selectedText
        ? range.to : range.from;
      this.view.dispatch({
        changes: { from: range.from, to: end, insert: text },
        userEvent: "input.paste",
      });
      return true;
    };
  }
}

export const attachmentEditor = ViewPlugin.fromClass(AttachmentEditor);

/** Locate the originating editor and anchor the eventual link insertion. */
export function anchorInsertion(event: ClipboardEvent | DragEvent, note: TFile, drop?: DragEvent) {
  const target = event.target as Element | null;
  const element = target?.closest?.(".cm-editor");
  const view = element ? EditorView.findFromDOM(element as HTMLElement) : null;
  if (!view || view.state.readOnly || view.state.field(editorInfoField, false)?.file !== note) return null;
  const controller = view.plugin(attachmentEditor);
  if (!controller) return null;
  if (drop) {
    const position = view.posAtCoords({ x: drop.clientX, y: drop.clientY });
    return position === null ? null : controller.anchor(note, position, position);
  }
  const { from, to } = view.state.selection.main;
  return controller.anchor(note, from, to);
}
