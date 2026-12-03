# Attachment Follower

[English](README.md)

为每篇 Markdown 笔记指定附件目录，在笔记改名或移动时，让受管理的附件目录随之迁移。

## 使用

打开「设置 → Attachment Follower」，选择附件目录的基准位置，填写模板并点击 **Save**。在 Markdown 笔记里粘贴截图或拖入文件即可使用。Obsidian 1.13.0 及以上版本也可以通过全局设置搜索找到这些选项。

在 Markdown 编辑器中粘贴截图或拖入本地附件，插件会保存文件，并在粘贴位置或落点插入链接。常见图片、音视频和 PDF 会以嵌入形式插入，同名文件会得到数字后缀。链接格式遵循 Obsidian 的设置。

下表列出笔记 `项目/会议记录.md` 在三种模板下的附件目录。

| 基准位置 | 模板 | 实际目录 |
| --- | --- | --- |
| 笔记所在目录 | `images/{note}`（默认） | `项目/images/会议记录/` |
| 笔记所在目录 | `资料/images-{note}` | `项目/资料/images-会议记录/` |
| 仓库根目录 | `attachments/{notePath}` | `attachments/项目/会议记录/` |

笔记相对模板的最后一级目录名须包含 `{note}`。仓库相对模板须以 `{notePath}` 结尾，它会展开为笔记从仓库根目录起算的路径，去掉 `.md`。

插件创建的目录会自动纳入管理。笔记改名或移动时，插件会使用创建该目录时的模板计算新位置，并按 Obsidian 的链接更新设置处理引用。要自动更新引用，请开启「设置 → 文件与链接 → 自动更新内部链接」。目标目录冲突或附件目录中包含笔记、Canvas、Bases 文件时，插件会提示并保留附件目录。删除笔记会保留其附件。

旧版 `note-attachment-folder` 的 `images/{note}` 结构可以继续使用。切换前禁用旧插件。打开已有附件目录的笔记，在命令面板执行 **Attachment Follower: Manage the current note's existing attachment folder**，即可将当前模板对应的目录纳入管理。使用此命令前，请确认该目录专属于当前笔记。

插件目前面向桌面版 Obsidian 的 Markdown 编辑器。Canvas、文件列表、其他插件的导入以及纯文本粘贴沿用各自的原有行为。设置和目录归属记录保存在当前仓库的插件数据中。插件在本地运行，无需账号或联网。

## 安装

在 Obsidian 1.8.7 或以上版本，把构建产物或 [GitHub Release](https://github.com/zentrix566/obsidian-attachment-follower/releases) 中的 `main.js` 和 `manifest.json` 放入仓库的 `.obsidian/plugins/attachment-follower/`，然后在「第三方插件」启用 **Attachment Follower**。

## 运行方式与常用命令

使用 Node.js 22.13 或更高的 22.x 版本，或 Node.js 24，并通过锁文件安装依赖。

```bash
npm ci
```

开发时监听源码变化，每次构建后把产物复制到测试仓库的插件目录，再重新加载插件。

```bash
npm run dev
```

检查 TypeScript 类型。

```bash
npm run check
```

使用 Obsidian 官方 ESLint 规则检查插件源码和清单。

```bash
npm run lint
```

生成发布文件 `dist/main.js` 和 `dist/manifest.json`。

```bash
npm run build
```

## 发布到 Obsidian 社区插件市场

1. 推送源码到 GitHub 默认分支。GitHub Actions 会构建插件并运行 Obsidian 审核规则。
2. 推送与 `manifest.json` 版本完全匹配的 Git 标签，例如 `1.0.0`。发布流程会构建并上传 `main.js` 和 `manifest.json` 到 Release 草稿。检查资产后发布该草稿。
3. 首次发布后，登录 Obsidian 社区目录，关联仓库所有者的 GitHub 账号，提交仓库 URL 并处理审核结果。[官方提交指南](https://docs.obsidian.md/Plugins/Releasing/Submit%20your%20plugin)

## 作者与许可证

zentrix566 · [MIT](LICENSE)
