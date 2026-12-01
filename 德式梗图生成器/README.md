# 德式桌游梗图生成器

输入游戏和情境，Codex 会为同一个桌边瞬间写三种短配文，推荐其中一条。免费 Imgflip、Premium 和本地模板都从这一步开始，用推荐稿出图。以下命令在仓库根目录用 PowerShell 7 运行，需要仓库的 Node 依赖、已配置模型访问的 Codex CLI 和网络连接。

## 先看三条配文

```powershell
node '德式梗图生成器/generate.mjs' --draft-only --game '璀璨宝石' --edition '基础版' --prompt '我刚凑齐宝石，上家盯了我一眼，把我想买的那张扣走了。'
```

`--draft-only` 在终端打印三条候选，并把 JSON 草稿存入 `德式梗图生成器/本地样图`。加 `--output '草稿.json'` 可指定保存路径。此模式无需 Imgflip 密钥，也不会调用 Imgflip。

每条候选的 `lines` 存放一至两行配文，可以是对手间的一问一答、拿牌前后的两句对照，或玩家没忍住的一句心声。`scenario.description` 记录实际局面，`scenario.ruleIds` 列出支撑它的本地规则编号。`selected` 从 1 开始计数，例如 `2` 表示推荐第二条。

配文从玩家实际说的话和手上的动作找梗，把包袱留在末尾。写法参考了两份公开技能，运行时无需安装技能或配置 MCP。[中文抽象梗写作](https://github.com/sybolzizek/chinese-abstract-meme-skill/blob/main/SKILL.md) · [meme-maker](https://github.com/xevrion/claude-skill-meme-making/blob/main/skills/meme-maker/SKILL.md)

## 生成第一张图

在 Imgflip 的 API 设置页创建密钥，再在当前 PowerShell 窗口运行下面两行。第一行会提示粘贴密钥并遮挡输入，第二行用免费静态图片接口制图。[Imgflip API 设置](https://imgflip.com/api-settings)

```powershell
$env:IMGFLIP_API_KEY = Read-Host 'Imgflip API Key' -MaskInput
node '德式梗图生成器/generate.mjs' --prompt '《璀璨宝石》：刚攒够宝石，上家就预订了我的目标牌。想要强颜欢笑的感觉。'
```

生成器核对候选引用的规则编号，再按推荐稿从 Imgflip 的 `get_memes` 接口返回的热门静态模板中选图。有密钥时，`caption_image` 把每行台词排入对应的模板文字框。网页使用 `--auto-template` 模式，无密钥时会下载原图并读取 Imgflip 编辑器的框位，将台词依次填入框内，输出 PNG。使用经典默认版式的模板按图内上下字幕排版。

成品保存在 `德式梗图生成器/本地样图`。同名 JSON 记录笑话、局面、规则编号、模板 ID、成品链接和实际调用的接口。用 `--output '路径/文件名.png'` 可以指定输出。Imgflip 托管的成品可凭链接访问，访问量低的图片可能被清理，本机会保存 PNG 副本。

## 让 Imgflip 根据笑话选图

已经开通 **Imgflip API Premium** 的账号可加 `--automeme`。此模式将完整中文笑话交给 Imgflip 的 `automeme`，由它在 2,048 个热门模板里自动匹配并出图。该接口只接收文案和可选的水印参数，中文匹配、字体和断行以成品为准。官方列价为每月 9.99 美元，含每月 50 次 automeme 生成，超额每次 0.02 美元。[官方 API 文档](https://imgflip.com/api)

```powershell
node '德式梗图生成器/generate.mjs' --automeme --prompt '《璀璨宝石》：新翻出的牌刚好能靠折扣免费买，狂喜！'
```

## 换游戏或使用手边的图片

可以在提示里写明游戏和版本，也可以用 `--game` 和 `--edition` 指定。未点名游戏时默认使用《璀璨宝石》基础版。生成器读取本地 Markdown 里的编号条目，核对原文时可以打开基础版的官方英文 PDF。[基础版规则条目](./璀璨宝石规则.md) · [官方英文规则 PDF](https://www.rulespal.com/rulebooks/splendor.pdf)

用 `--rules '路径/游戏规则.md'` 可指定自己的规则文件。首行可写游戏和版本，例如 `# 璀璨宝石基础版`。每条机制单列一行，写成 `- R2 回合结束时最多持有十枚筹码，黄金也计入上限。` 这样的编号条目。指定的版本缺资料，或现有条文无法支持提示中的机制时，生成器就写催回合、想再开一局等通用桌边情境。这类候选的 `description` 为空，`ruleIds` 为 `[]`。

手边已有配图时，`--template` 会把图片一同交给 Codex。写稿时会考虑图里的表情和动作，推荐稿用本地白底标题排版，无需 Imgflip 密钥。

```powershell
node '德式梗图生成器/generate.mjs' --template '德式梗图生成器/模板/08a384cd9ba5f731b291420b25c3917f5eeadb4d.png@920w_874h.webp' --prompt '用基础版《璀璨宝石》编一个让人无奈的局面'
```

本地模板默认是上方白底旧标题、下方一张配图。自动识别分界有偏差时，用 `--crop-top` 指定配图开始的像素行。无标题的本地图用 `--crop-top 0`。
