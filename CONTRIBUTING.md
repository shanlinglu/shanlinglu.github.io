# 投稿指南

山泠庐的作品分为手记和游戏。文章、测评、教程和带互动演示的文章归入手记；以游玩为主要入口的作品归入游戏。栏目按标签收录手记，一篇可以加入多个栏目并共用同一个固定网址。宿舍生活照片可从「拾光旅路」上传。

## 发布一件作品

打开主站仓库，按英文句点键 `.` 进入 GitHub 网页编辑器。复制 `templates/work` 到 `works/<作品目录名>`。目录名用小写英文字母、数字和短横线，例如 `campus-walk`，发布后的地址是 `/works/campus-walk/`。`games` 和 `notes` 已用于筛选页。[主站仓库](https://github.com/shanlinglu/shanlinglu.github.io) · [作品模板](https://github.com/shanlinglu/shanlinglu.github.io/blob/main/templates/work/index.md)

把模板里的标题、公开署名、简介和 `added` 换成自己的。`added` 是作品首次收录到本站的日期，同日分批上传可再填北京时间，例如 `addedTime: '16:30:00'`。已在别处发表的手记另填原发表日期 `date`。两种日期都使用带引号的 `YYYY-MM-DD`。修订旧作品时保留原收录时间。

```yaml
---
title: 操场一圈究竟有多长？
author: 我的署名
type: 手记
summary: 用手机轨迹和皮尺比较两次测量。
entry: article
added: '2026-11-30'
tags: []
---
```

**写手记**时，在第二行 `---` 下方填写 Markdown 正文。用 `##` 和 `###` 写小标题，行内公式写作 `$a^2+b^2=c^2$`，独立公式用上下各一行的 `$$` 包住。图片放在手记目录内，用 `![图注](images/example.webp)` 引用。可以填写封面 `cover`、原文网址 `source`、剧透提示 `spoiler`。

**发布游戏**时，改成 `type: 游戏`。将 HTML、CSS、JavaScript 和图片放入作品目录，`entry` 填实际入口，例如 `play.html`。独立部署的游戏直接填写完整的 HTTPS 试玩网址。游戏封面用 `cover` 指向本地图片，源码地址可以填入 `source`。[《山径接线员》示例](https://github.com/shanlinglu/shanlinglu.github.io/tree/main/works/ridge-relay)

## 把手记收进栏目

找到栏目 `index.md` 里的 `tag`，在手记的 `tags` 里加入同一个标签。例如 `tags: [单机游戏]` 会将手记收进「涵盖の单机游戏坊」。一篇手记有多个标签时，各栏目都会链接到同一篇正文。

新手记可以放在自己的作品目录。给已有栏目续稿时，也可以沿用 `works/<栏目>/articles/<篇名>/index.md` 的存放方式，新文章的地址为 `/works/<栏目>/<篇名>/`。两种方式都通过 `tags` 选择收录栏目。

## 开一个栏目

将 `templates/collection` 复制到 `works/<栏目目录名>`，填写栏目名称、署名、简介和 `tag`，在正文写导语。可用 `cover` 指定栏目目录中的封面图。[栏目模板](https://github.com/shanlinglu/shanlinglu.github.io/blob/main/templates/collection/index.md)

- 游戏评论或随笔用 `sort: date`，最新发表的手记排在前面，未填发表日期时采用本站收录日期。
- 系列教程用 `sort: chapter`，在各篇手记里填正整数章号，例如 `chapter: 2`。

给手记加好标签后，栏目卡、篇数、目录和前后篇链接会随构建自动生成。栏目卡统一展示最新收录的一篇手记，读者点开篇名就能读到这次更新。首页「最近上新」逐篇列出全站最近收录的三篇手记。同批收录的系列章节时间相同时，较大的章号先展示；进入栏目后仍按设定的目录顺序阅读。

## 给「拾光旅路」添加照片

在首页「拾光旅路」预览旁点「添加照片」，或点独立相册右上角的上传图标。登录有主站仓库写入权限的 GitHub 账号后，可一次选择多张 JPG、PNG、WebP、GIF 或 AVIF 照片。HEIC 照片可先导出为 JPG。请使用不同的文件名，以免覆盖已有照片。[直接打开上传页](https://github.com/shanlinglu/shanlinglu.github.io/upload/main/public/journey-photos)

文件应提交到 `main` 分支的 `public/journey-photos/`。如果选择提交到新分支，先将 PR 合并到 `main`。等 GitHub Pages 部署成功后刷新相册。独立相册每次打开会随机排序。[查看部署记录](https://github.com/shanlinglu/shanlinglu.github.io/actions)

## 提交和预览

在网页编辑器左下角从 `main` 新建分支，提交并推送更改。回到 GitHub，点 **Compare & pull request**，写明作品怎么看或怎么玩，再点 **Create pull request**。

在 PR 的 **Checks** 中查看构建结果。打开对应的 Actions 运行，在 **Artifacts** 下载并解压 `site-preview`。在含 `index.html` 的目录运行 `python3 -m http.server 8000`，然后访问 `http://localhost:8000`。Windows 也可以用 `py -m http.server 8000`。

请室友在手机上从作品总览打开手记、检查目录顺序，或进入游戏试一局。确认后合并 PR，Pages 部署完成就能访问新版。[发布记录](https://github.com/shanlinglu/shanlinglu.github.io/actions) · [山泠庐](https://shanlinglu.github.io/)
