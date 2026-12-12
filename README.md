# StarMate

[![构建与测试](https://github.com/Haven-Lv/StarMate/actions/workflows/build.yml/badge.svg)](https://github.com/Haven-Lv/StarMate/actions/workflows/build.yml) · [下载最新版](https://github.com/Haven-Lv/StarMate/releases/latest) · [反馈问题](https://github.com/Haven-Lv/StarMate/issues)

在 Edge 或 Chrome 的原生侧边栏里搜索公开 GitHub Stars、查看最近收藏，与 AI 讨论项目。StarMate 不向 GitHub 页面注入脚本，不会替你加星、取消收藏或写入标签。

<p>
  <img src="docs/home.png" width="310" alt="StarMate 公开星标入口">
  <img src="docs/chat.png" width="310" alt="带思考折叠区和网页链接的 AI 回复">
</p>

## 快速安装

1. 在 [Releases](https://github.com/Haven-Lv/StarMate/releases/latest) 下载 **StarMate-v1.1.0.zip**，不要下载 GitHub 自动生成的 Source code。
2. 把 ZIP 解压到固定目录。打开 `edge://extensions/` 或 `chrome://extensions/`，启用开发人员模式。
3. 选择「加载解压缩的扩展」，选中直接包含 `manifest.json` 的文件夹。点击浏览器工具栏的 StarMate 图标打开侧栏。
4. 输入 GitHub 用户名，点击「同步公开 Stars」。公开收藏无需 GitHub Token。

**从旧版本升级**时先备份旧目录，然后将新版文件放到原路径，在扩展管理页点「重新加载」。保持路径和扩展 ID 不变，避免卸载时丢失历史。若其他扩展接管了 Stars 页面，请单独停用它们。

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

- 用户名和公开星标资料来自 GitHub REST API。匿名请求受 GitHub 限流影响，同步失败时保留上次成功的快照。
- 仓库缓存、对话、服务返回的思考和设置存在本机扩展存储中。切换 GitHub 用户前会确认是否替换本机对话。卸载会清除数据。
- 首次进行 AI 问答时，插件会询问是否允许把问题、最近最多 6 条有效消息以及最多 100 条公开仓库摘要发往所选网关。单独展示的推理字段不会作为历史消息再次发送。网关可能向上游转发请求。请勿在问题中粘贴凭据。
- 「测试连接」发送一条简短的测试问题，「获取模型列表」访问配置服务的模型接口。StarMate 没有中转服务器，无需读取 GitHub Cookie。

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
```

Linux 无桌面环境可用 `xvfb-run -a node smoke.mjs`。浏览器测试会占用测试机的本地 3425 端口，请在独立环境运行。GitHub Actions 使用模拟 GitHub 数据和本地分段响应服务，验证真实 Chromium 扩展页中的消息顺序、增量渲染、历史恢复和错误处理。加载目录为 `dist/`。

提交问题时请附浏览器版本、插件版本、协议、响应模式和脱敏后的错误信息，不要上传 API Key 或完整对话。
