# TokenLens Lite

在 Windows 版 Codex 的输入框上方查看会话累计 Token 和上下文余量，在每条回复下方查看本轮输出 Token 和总耗时。

```text
                                  864 tokens · 38.61s

                                 累计 8.99M  剩余 148.2K
┌──────────────────────────────────────────────────┐
│ 和 Codex 一起工作                                  │
└──────────────────────────────────────────────────┘
```

*示意数据。将鼠标悬停在输入框上方的统计栏，可查看输入、输出、缓存命中率和上下文用量。*

## 快速开始

1. 准备 Windows、Microsoft Store 版 Codex 和 [Node.js 22 或更高版本](https://nodejs.org/)。确保 PowerShell 能运行 `node -v`。
2. 从 [Releases](https://github.com/mxrush129/TokenLens-Lite/releases/latest) 下载 `TokenLens-Lite.zip`，解压到固定目录。
3. 等当前任务完成，从系统托盘完全退出 Codex，然后双击 `Start.cmd`。保留同目录下的全部文件。
4. 打开对话并发送消息。收到用量事件后，统计栏会更新。未记录的历史轮次不会自动补齐。

如需登录 Windows 时启动，可将 `Start.cmd` 的快捷方式放入 `Win + R` → `shell:startup` 打开的文件夹。删除该快捷方式即可取消自启。工具本身不会创建启动项。

## 工作方式和限制

- 这是非官方桌面端扩展。在 Windows 商店版 26.1209.5187.0 上验证过，客户端更新可能改变页面布局和事件。
- 启动器通过本机调试接口将 `meter.js` 加载到主窗口，成功后退出，无需额外常驻进程。只对本次启动生效。整页刷新后可重新运行 `Start.cmd`。
- **仅在可信电脑上使用。** 本机调试端口会一直开放到 Codex 完全退出。其他本机程序可能通过该端口读取或控制客户端。启动前可检查 [启动脚本](start.ps1) 和 [加载器](load.mjs)。
- 统计在本地完成，最多保留最近 1,000 轮的标识和统计数据。脚本不上传会话内容。完全退出后使用官方图标启动即可恢复原版，本地统计仍保留。

更多细节见 [使用说明](使用说明.md)。

## 致谢与许可

会话识别逻辑改编自 [LingYingNX/TokenLens-for-Codex](https://github.com/LingYingNX/TokenLens-for-Codex/tree/e9c3ad7c115e593d8f5e628ea86ac6e49c26c7e7)，保留 [MIT License](LICENSE)。
