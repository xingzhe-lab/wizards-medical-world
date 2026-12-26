# wizards的医学世界

[打开博客](https://xingzhe-lab.github.io/wizards-medical-world/)

在 [content](content) 中添加 Markdown 文件，编辑 [首页](content/index.md) 加入文章链接。可以直接使用 Obsidian 双链，例如 `[[reading-note|医学文献阅读笔记模板]]`。

这是公开仓库。即便文章标为草稿，提交的文件和历史版本也公开可见。请勿提交患者身份信息、未脱敏病例或私人笔记。

本地使用 Node.js 24，首次运行 `npm ci`，再用 `npx quartz build --serve` 预览。推送到 main 后，[GitHub Actions](https://github.com/xingzhe-lab/wizards-medical-world/actions) 自动构建并部署到 GitHub Pages。

## 经方书库

书库按原目录索引，正文采用分块压缩的 JSON 存储，可在阅读页下载单篇。书库搜索匹配路径和篇名。未找到目标的 Obsidian 双链显示为普通文字。

更新时在本地用 Python 3 运行 `python pack.py "笔记目录"`。该命令重新生成整套书库。请在提交前复核隐私和公开范围，自动遮蔽规则不能保证完整脱敏。提交并推送到 main 后，由 GitHub Actions 自动发布。本站不直接读取本机文件夹。

## 书架首页

运行 `node quartz/bootstrap-cli.mjs build` 后再运行 `node shelves.mjs`，将书架和阅读器写入 public。书目按文章所在目录自动生成。原来的 library/#文章编号 仍可使用。最近阅读记录只保存在浏览器本地。

更新脑病分区时运行 `python pack.py "脑病笔记目录" --brain`。此模式只替换脑病分区。普通模式只更新经方、经方杂文和伤寒。两种模式均保留另一组正文与索引。

更新医话时使用 `python pack.py "医话笔记目录" --yihua`。此分区保留医话_md 路径前缀，以便原有文章引用书库中的医话条目。三个打包模式各自更新本组数据并保留其余分区。

中医分区使用 `python pack.py "中医笔记目录" --zhongyi` 单独更新。按原目录分册，跳过空白正文，保留其余分区。打包后运行 Quartz 构建和 `node shelves.mjs`，核对书目及篇数。

使用 `python pack.py "西医笔记目录" --xiyi` 更新西医分区。每个含正文的目录对应一册。分类来自第一层目录，书架搜索也匹配专科和上级书名。原文插图保留外链。
