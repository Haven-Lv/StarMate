# StarMate

[![构建与测试](https://github.com/Haven-Lv/StarMate/actions/workflows/build.yml/badge.svg)](https://github.com/Haven-Lv/StarMate/actions/workflows/build.yml) · [下载最新版](https://github.com/Haven-Lv/StarMate/releases/latest) · [反馈问题](https://github.com/Haven-Lv/StarMate/issues)

打开 GitHub Stars 页面即可使用悬浮助手，也可以在 Edge 或 Chrome 的原生侧边栏里搜索公开 GitHub Stars、查看最近收藏，与 AI 讨论项目。StarMate 只读查询，不会替你加星、取消收藏或写入标签。

<p>
  <img src="docs/home.png" width="310" alt="StarMate 公开星标入口">
  <img src="docs/chat.png" width="310" alt="带思考折叠区和网页链接的 AI 回复">
</p>

## 双模式与 1.2.0 升级

已使用 1.2.0 正式版时，先在设置中导出 JSON 备份。关闭侧栏，将 [StarMate-v1.3.0.zip](https://github.com/Haven-Lv/StarMate/releases/download/v1.3.0/StarMate-v1.3.0.zip) 解压覆盖到原加载目录，在原扩展卡片点「重新加载」。允许扩展在 github.com 上运行，再刷新已打开的 Stars 页面。保持原浏览器个人资料和固定 ID 即可沿用本机数据，无需迁移包。

| 入口 | 使用方法 |
| --- | --- |
| 网页助手 | 进入 `github.com/用户名?tab=stars`、`github.com/stars` 或其下的列表页时，默认在右侧展开。浮窗会遮挡一部分页面，不改变正文宽度。 |
| 原生侧栏 | 点击浏览器工具栏的 StarMate 图标，或点浮窗顶部的 ◧。可跨网页使用，宽度由浏览器管理。 |
| 调整位置 | 点 ⇄ 换边，拖动面板内侧边缘调宽。点 − 收起，拖动星形按钮调整高度，再点一次展开。快捷键为 Alt + Shift + S，冲突时可在扩展快捷键中修改。 |

在「设置 → GitHub 网页助手」可选择自动展开、仅显示按钮、记住上次展开状态或仅用原生侧栏。还可选在仓库首页显示。若浮窗没有出现，请检查网站访问权限和显示模式，然后刷新网页。

两种模式共用同一浏览器个人资料中的公开 Stars 快照、AI 设置、授权和聊天历史。查看其他用户的 Stars 页面不会自动切换已同步的账号。流式回复在发送问题的面板里显示，保存后同步到另一边。同时编辑同一段对话时，冲突的回复会分开保留。离开页面前请等回复完成，避免关闭浮窗中正在进行的请求。

## 1.0 / 1.1 用户请先迁移

**先不要卸载旧版，也不要用正式版覆盖旧目录。** 旧版没有固定 ID，两个 StarMate 图标可能分别保存着不同的聊天记录。新 ID 无法读取其他扩展的数据库，复制插件文件夹也不能备份浏览器中的聊天记录。

| 下载文件 | 用途 |
| --- | --- |
| [StarMate-v1.3.0.zip](https://github.com/Haven-Lv/StarMate/releases/download/v1.3.0/StarMate-v1.3.0.zip) | 日常使用的正式版 |
| [StarMate-Migration-v1.3.0.zip](https://github.com/Haven-Lv/StarMate/releases/download/v1.3.0/StarMate-Migration-v1.3.0.zip) | 仅用于在旧 ID 下导出数据 |
| [SHA256SUMS.txt](https://github.com/Haven-Lv/StarMate/releases/download/v1.3.0/SHA256SUMS.txt) | 校验以上两个压缩包 |

1. 在原浏览器、原个人资料下打开扩展管理页。记下旧扩展 ID 和「详细信息」中显示的实际加载路径。若有两份，先停用一份，逐一操作。
2. 关闭旧侧栏。备份旧版程序目录，将 **Migration 包内的文件**覆盖到实际加载目录的同一层。点击原卡片的「重新加载」，确认 ID 没变。不要把迁移 ZIP 拖入浏览器，不要点击「加载解压缩的扩展」新增迁移副本。
3. 打开侧栏，进入「设置 → 备份与迁移 → 导出备份」，妥善保存 JSON。若旧记录为空，先核对加载路径、ID 和浏览器个人资料。若有多个旧 ID，分别导出，并保留全部文件。
4. 将**正式版**解压到独立目录并加载。首次打开可直接选择「设置与导入备份」。选择 JSON，核对账号和数量，按需勾选「同时导入上方网关配置和语言」，点击「确认合并」。逐份导入同一账号的备份。
5. 核对历史对话、星标和模型设置，按需重新填写 API Key。远端服务请在设置页再次保存以授予域名权限。确认成功后再考虑移除旧版。

从 1.2.0 起，正式版解压安装时的固定 ID 为 `jbighmjcklpmiafecbkdbhlfmheomplh`。该 ID 由清单公钥确定，不能把旧版的随机 ID 自动转成新 ID。后续更新请保留原安装目录和个人资料，先导出备份，再用正式版覆盖文件并重新加载。商店发行版的 ID 可能不同。

## 备份与授权

- 导出的是明文 JSON，包含已保存的配置、仓库快照、聊天与思考内容。请不要公开分享。API 密钥和授权记录不随备份迁移，手动粘贴到聊天里的敏感信息仍会随聊天导出。
- 只导入可信来源的 StarMate 备份，单文件上限 100 MB。同一账号保留较新的仓库快照、合并对话、跳过内容完全相同的对话。不同账号不能直接合并。默认保留本机网关配置。导入后会重置会话密钥和 AI 授权。
- AI 对话首次发送时可选择仅本次浏览器会话、记住账号与网关地址或取消。长期授权保存在本机。切换账号、更改网关地址、导入备份或在设置中点击「撤销授权」后需重新确认。
- 每天通过 GitHub Releases API 检查一次最新稳定版，发现更新时显示工具栏标记和下载入口。可以在设置里关闭或手动检查。检查请求不上传收藏与聊天，插件不会自行替换本地程序文件。

## 快速安装

1. 在 [Releases](https://github.com/Haven-Lv/StarMate/releases/latest) 下载 **StarMate-v1.3.0.zip**，不要下载 GitHub 自动生成的 Source code。
2. 把 ZIP 解压到固定目录。打开 `edge://extensions/` 或 `chrome://extensions/`，启用开发人员模式。
3. 选择「加载解压缩的扩展」，选中直接包含 `manifest.json` 的文件夹。点击浏览器工具栏的 StarMate 图标打开侧栏。
4. 输入 GitHub 用户名，点击「同步公开 Stars」。公开收藏无需 GitHub Token。

若其他扩展接管了 Stars 页面，请单独停用它们。

## 如何使用

| 想做什么 | 操作或示例 |
| --- | --- |
| 浏览公开收藏 | 点击用户名，或输入「查看我的列表」 |
| 按收藏时间排序 | 「最近收藏的 5 个仓库」使用 GitHub 的 `starred_at` |
| 本地查找 | 「搜索 TypeScript」「搜索 android ai」匹配仓库名、描述、语言和 Topics |
| 本地统计 | 「我收藏的仓库总数是多少？」 |
| AI 分析 | 「分析前 3 个项目的用途，给出项目主页和推荐标签」 |
| 追问 | 「上述项目中哪个更适合初学者？请说明依据」 |

本地查询不调用模型。列表是公开 Stars 的本地快照，不包含私有仓库或 GitHub 自建 Lists。点击刷新按钮手动更新。仓库名可打开 GitHub 页面，有主页的项目还会显示独立的官网链接。升级后请重新同步一次以获取主页字段。

Enter 发送，Shift + Enter 换行。发送后问题立即出现在对话里。点击方块停止请求，点击「再次提问」可编辑后重发。聊天记录可通过顶部的历史按钮恢复。

## 连接 AI

打开右上角设置，填写服务地址和模型。可以获取模型列表，也可以手填服务端的模型 ID。测试连接后点「保存设置」。

| 配置 | 示例或默认值 |
| --- | --- |
| Base URL | `http://127.0.0.1:3425/v1`（本机 Magpie） |
| 模型 | `auto/glm-5.3-flash`，需由你的网关实际提供 |
| 协议 | Chat Completions 或 Responses API |
| 模式 | 自动优先 SSE，也可以固定 SSE 或 JSON |
| 输出上限 | 8192 tokens，按模型限制调整 |
| API Key | 按服务要求填写，只保存在本次浏览器会话中 |

地址填写到 API 根路径即可。插件会追加 `/models`、`/chat/completions` 或 `/responses`。远端服务只接受 HTTPS，按需申请对应主机权限。兼容 OpenAI 接口的本地服务可使用 localhost 或 127.0.0.1，例如 Ollama 的 `http://localhost:11434/v1`。

### 流式输出和思考

- **自动**先请求流式输出。若接口拒绝流式参数（400 / 422）或首次解析失败且没有正文，最多再尝试一次 JSON，请求可能产生额外费用。收到部分正文后不会自动重放。429 限流请稍后手动重试。
- **SSE** 固定请求流式输出。服务或反向代理若缓冲整个响应，文字仍可能一次性出现。**JSON** 等完整响应返回后再展示。
- 模型返回 `reasoning_content`、`reasoning`、Responses 推理摘要或开头的 `<think>` 片段时，侧栏会单独展示。正文开始后可展开「查看思考」。没有公开思考内容的模型只显示正文。
- 不依赖 Function Calling。AI 回答中的 HTTP(S) 链接可在新标签页打开。模型可能生成错误网址，访问前请核对目标域名。不会自动加载远程图片或执行回答里的代码。

## 数据与隐私

- 为识别 GitHub 站内跳转，正式版在 https://github.com/ 下运行内容脚本，根据网址决定是否显示面板。它不抓取网页正文。聊天界面由独立的扩展页面承载，自动展开不会自动向 AI 发消息。网页显示偏好单独保存在本机，不包含在 JSON 备份内。
- 用户名和公开星标资料来自 GitHub REST API。匿名请求受 GitHub 限流影响，同步失败时保留上次成功的快照。
- 仓库缓存、对话、服务返回的思考和设置存在本机扩展存储中。切换 GitHub 用户前会确认是否替换本机对话。卸载会清除数据。
- 未授权时进行 AI 问答，插件会询问是否允许把问题、最近最多 6 条有效消息以及最多 100 条公开仓库摘要发往所选网关。单独展示的推理字段不会作为历史消息再次发送。网关可能向上游转发请求。请勿在问题中粘贴凭据。
- 「测试连接」发送一条简短的测试问题，「获取模型列表」访问配置服务的模型接口。StarMate 没有中转服务器，无需读取 GitHub Cookie。

## 更新记录

- [v1.3.0](https://github.com/Haven-Lv/StarMate/releases/tag/v1.3.0) Stars 网页助手、双模式数据同步、悬浮按钮与快捷键。
- [v1.2.0](https://github.com/Haven-Lv/StarMate/releases/tag/v1.2.0) 固定解压版 ID，提供迁移包、备份合并、授权管理和更新检查。
- [v1.1.0](https://github.com/Haven-Lv/StarMate/releases/tag/v1.1.0) 发送即显示，支持流式回复、思考折叠和项目链接。

## 开发与测试

基于 Manifest V3、React、TypeScript、Vite 和 IndexedDB。使用 Node.js 22。

```sh
npm ci
npm test
npm run build
python -m pip install pillow
python icon.py
npx playwright install chromium
node smoke.mjs
cp -r dist migration
jq 'del(.key, .content_scripts, .web_accessible_resources)' dist/manifest.json > migration/manifest.json
node release-test.mjs
node overlay-test.mjs
```

Linux 无桌面环境可用 `xvfb-run -a node smoke.mjs`。浏览器测试会占用测试机的本地 3425 端口，请在独立环境运行。GitHub Actions 使用模拟 GitHub 数据和本地分段响应服务，验证真实 Chromium 扩展页中的消息顺序、增量渲染、历史恢复和错误处理。网页助手测试通过模拟 GitHub 页面验证站内跳转、正文尺寸、收起与展开，以及浮窗与侧栏入口页之间的双向同步。加载目录为 `dist/`。

提交问题时请附浏览器版本、插件版本、协议、响应模式和脱敏后的错误信息，不要上传 API Key 或完整对话。
