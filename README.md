# wizards的医学世界

[打开博客](https://xingzhe-lab.github.io/wizards-medical-world/)

在 [content](content) 中添加 Markdown 文件，编辑 [首页](content/index.md) 加入文章链接。可以直接使用 Obsidian 双链，例如 `[[reading-note|医学文献阅读笔记模板]]`。

这是公开仓库。即便文章标为草稿，提交的文件和历史版本也公开可见。请勿提交患者身份信息、未脱敏病例或私人笔记。

本地使用 Node.js 24，首次运行 `npm ci`，再用 `npx quartz build --serve` 预览。推送到 main 后，[GitHub Actions](https://github.com/xingzhe-lab/wizards-medical-world/actions) 自动构建并部署到 GitHub Pages。
