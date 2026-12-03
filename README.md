# Attachment Follower

[简体中文](README.zh-CN.md)

Save attachments to custom folders for each Markdown note and move managed folders when their notes are renamed or moved.

## Features

Paste a screenshot or drop a local file into the Markdown editor to save it and insert a link at the paste or drop position. Common image, audio, video, and PDF formats are embedded. Duplicate filenames get a numeric suffix, and links follow your Obsidian settings.

Choose a base folder and save a template in **Settings → Attachment Follower**. For a note at `Projects/Meeting notes.md`, these templates produce the following folders.

| Base folder | Template | Attachment folder |
| --- | --- | --- |
| Note's folder | `images/{note}` (default) | `Projects/images/Meeting notes/` |
| Note's folder | `media/images-{note}` | `Projects/media/images-Meeting notes/` |
| Vault root | `attachments/{notePath}` | `attachments/Projects/Meeting notes/` |

For templates relative to the note, the final folder name must contain `{note}`. For templates relative to the vault, the template must end with `{notePath}`, which expands to the note's path from the vault root without the `.md` extension.

Folders created by the plugin are managed automatically. When you rename or move a note, the plugin uses the folder's original template to compute the new location. To update references automatically, enable **Settings → Files and links → Automatically update internal links**. The plugin keeps the folder in place and shows a notice if the destination already exists or the folder contains a note, Canvas file, or Bases file. Deleting the note leaves its attachments in place.

To migrate from `note-attachment-folder`, disable the old plugin first. Open a note with an existing attachment folder and run **Attachment Follower: Manage the current note's existing attachment folder** from the command palette to adopt the folder that matches the current template. Use this command for folders that belong exclusively to the current note.

Attachment Follower works in the Obsidian desktop Markdown editor. Canvas, the file explorer, imports by other plugins, and plain-text paste keep their usual behavior. The plugin stores settings and folder ownership records in the current vault and runs locally without an account or internet connection.

## Installation

On Obsidian 1.8.7 or later, copy `main.js` and `manifest.json` from the build output or the [latest GitHub release](https://github.com/zentrix566/obsidian-attachment-follower/releases/latest) into `.obsidian/plugins/attachment-follower/` in your vault. Then enable **Attachment Follower** under **Settings → Community plugins**.

## Development

Use Node.js 22.13 or later in the 22.x series, or Node.js 24. Install dependencies from the lockfile.

```sh
npm ci
```

Watch for source changes. After each build, copy the files from `dist/` into the plugin folder in your test vault and reload the plugin.

```sh
npm run dev
```

Check TypeScript types.

```sh
npm run check
```

Check the plugin source and manifest with Obsidian's ESLint rules.

```sh
npm run lint
```

Build the release files `dist/main.js` and `dist/manifest.json`.

```sh
npm run build
```

## Publishing to the Obsidian Community directory

1. Push the source to the default branch on GitHub. GitHub Actions builds the plugin and runs Obsidian's review checks.
2. Push a Git tag that exactly matches the version in `manifest.json`, such as `1.0.0`. The release workflow builds the plugin and attaches `main.js` and `manifest.json` to a draft release. Review the assets and publish the draft.
3. For the initial submission, sign in to the Obsidian Community directory, connect the GitHub account that owns the repository, and submit the repository URL. Follow up on any review findings. [Official submission guide](https://docs.obsidian.md/Plugins/Releasing/Submit%20your%20plugin)

## Author and license

zentrix566 · [MIT](LICENSE)
