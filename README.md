# StarMate

在 Edge / Chrome 原生侧栏中查看公开 GitHub Stars。无页面注入、无 GitHub Token、无服务器、无写入权限。点击工具栏图标打开，输入 GitHub 用户名同步。列表、最近收藏、关键词和数量查询在本地执行。自建 Lists 与私有仓库暂不支持。

AI 默认使用 Magpie。首次发送前确认数据范围。只向配置的端点发送问题、近期对话与匹配的公开仓库摘要，模型输出无法操作 GitHub。可在设置中选择 Chat Completions 或 Responses、JSON 或 SSE。API 密钥只保留在浏览器会话中。历史与缓存保存在本机，卸载会清除。请勿在聊天中粘贴密钥。

从 Actions 下载 StarMate，解压后在扩展管理页启用开发人员模式，加载包含 manifest.json 的文件夹。旧的星标管理扩展需单独停用才能恢复 GitHub 原生页面。

开发使用 Node 22，npm install、npm test、npm run build。CI 运行真实 Chromium 扩展测试，测试数据来自本地模拟端点。
