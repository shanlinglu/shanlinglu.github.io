# 山泠庐 Shanlinglu

一个宿舍的创意试验场，收录游戏、手记和宿舍相册。主站用 Astro 生成静态网页，由 GitHub Pages 托管。[访问山泠庐](https://shanlinglu.github.io/) · [投稿指南](CONTRIBUTING.md)

## 本地运行

安装 Node.js 24 LTS，在仓库根目录运行：

```sh
npm ci
npm run dev
```

终端会显示本地预览地址。运行 `npm run build` 生成 `dist/`，再用 `npm run preview` 检查生产版本。

在本地首页选择「游戏 → 德式桌游meme生成器」，输入牌局经过，出图后点击「保存 PNG」。本机服务调用 `德式梗图生成器/generate.mjs --auto-template`，用 Codex 按配文从 Imgflip 的实时热门模板中选图。默认下载模板在本机排中文，启动服务时已设置 `IMGFLIP_API_KEY` 则由 Imgflip 制图。需要 Windows、PowerShell 7、可访问模型的 Codex CLI，以及能连通 Imgflip API 和图片服务器的网络。

需要代理访问 Imgflip 时，在仓库根目录的 `.env.local` 设置 `IMGFLIP_HTTPS_PROXY` 为本机 HTTP 代理地址。这个设置只用于 Imgflip 请求。

## 投稿与发布

手记与游戏使用 `templates/work`，栏目使用 `templates/collection`。将模板复制到 `works/<目录名>`，填写资料并提交 PR。栏目通过标签收录手记，目录可以按章号或发表日期排序。[查看投稿步骤](CONTRIBUTING.md)

仓库默认分支为 `main`。在 **Settings → Pages → Source** 选择 **GitHub Actions**。PR 执行构建，合并到 `main` 后自动部署。若上线后发现问题，可通过 GitHub 的 **Revert** 为已合并的 PR 创建回退提交，再次构建并部署。

## 首页内容

「最近上新」逐篇显示最近收录的三篇手记。栏目卡显示该栏目最新收录的一篇，目录和前后篇按栏目自己的顺序排列。投稿时遵循仓库根目录的 [AGENTS.md](AGENTS.md)。

作品选登、栏目和游戏目前使用静态展示顺序。迁移到自有服务器时，可在 [首页排序接口](src/lib/popularity.ts) 接入按作品或栏目固定网址排列的热度结果。

## 首发验收

请一位初次投稿的室友独立按照投稿指南提交一件作品。在校园 Wi-Fi 和手机流量下分别打开首页，进入每件作品，玩完一局或读完一页。记录设备、网络、打开失败的具体地址和时间，方便复查。

绑定自定义域名时，在仓库的 Pages 设置中添加域名，再按 GitHub 指引配置 DNS 并启用 HTTPS。域名持有人和续费安排由小组约定。需要跨设备存档、多人联机等功能时，可以为对应作品单独部署后端。[GitHub Pages 域名指南](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site)
