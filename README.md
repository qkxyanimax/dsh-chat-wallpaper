# dsh-chat-wallpaper

[![stars](https://img.shields.io/github/stars/qkxyanimax/dsh-chat-wallpaper?style=flat-square)](https://github.com/qkxyanimax/dsh-chat-wallpaper/stargazers)
[![license](https://img.shields.io/github/license/qkxyanimax/dsh-chat-wallpaper?style=flat-square)](LICENSE)
[![last commit](https://img.shields.io/github/last-commit/qkxyanimax/dsh-chat-wallpaper?style=flat-square)](https://github.com/qkxyanimax/dsh-chat-wallpaper/commits/main)
[![verify](https://img.shields.io/github/actions/workflow/status/qkxyanimax/dsh-chat-wallpaper/verify.yml?style=flat-square&label=verify)](https://github.com/qkxyanimax/dsh-chat-wallpaper/actions/workflows/verify.yml)

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的对话区加一张壁纸：壁纸只铺在**对话列**后面，侧边栏、设置页不动。右上角图标打开设置面板。

> 插件只改写前端表现层，不碰 DSH 本体，禁用即完全还原。

版本变更见 [CHANGELOG.md](CHANGELOG.md)。

## 功能

| 项目 | 说明 |
|---|---|
| 壁纸区域 | 只覆盖对话列，从标签栏下划线以下开始 |
| 遮罩（scrim） | 0–100%，100% 是纯白完全不透明，控制对话区的可读性 |
| 侧栏遮罩 | 时间轴底下那条独立的半透明底，单独调深浅 |
| 裁切高度 | 正文在输入卡片上边缘以上多少开始不渲染 |
| 缩放 | 100–180%，每张图独立保存 |
| 取景 | 预览图上点一下/拖一下设定焦点，每张图独立保存 |
| 幻灯片 | 10 秒 / 30 秒 / 1 分钟 / 5 分钟 / 10 分钟 / 30 分钟 / 1 小时 |
| 随机顺序 | 勾选后随机切图，不会连续重复同一张 |
| 只看壁纸 | `Ctrl+Shift+B` 或面板按钮，隐藏所有界面只剩壁纸；按任意键或移动鼠标恢复 |
| 时间轴诊断 | 面板里勾选后在左下角显示最近 8 次时间轴状态变化，用于排查时间轴不显示或闪烁 |

图片切换做了**交叉淡入**：新图先解码，解码完成后淡入，画面上始终有一张已解码的图，不会有闪屏。

## 安装

```bash
dsh plugin add /path/to/dsh-chat-wallpaper
# 或从 Git 仓库
dsh plugin add https://github.com/qkxyanimax/dsh-chat-wallpaper
```

装好后在插件列表里启用，重启 DSH。

也可以手动放进 profile：

```
~/.dsh/profiles/<profile>/node_modules/dsh-chat-wallpaper
```

## 更新

插件页的版本标签显示的是**当前已安装**的版本。从 Git 地址安装的副本没有 npm 版本列表，DSH 插件页不会自动提示新版本；需要手动更新：

1. 查看 [CHANGELOG.md](CHANGELOG.md) 或仓库的 Releases 页面，确认有新版本。
2. 在插件页卸载当前版本。
3. 重新「添加插件」，填入仓库地址安装。
4. 重启 DSH。重装后插件页的版本标签会变成新版本（例如 `v1.1.0`）。

`~/.dsh/backgrounds/` 里的壁纸不受影响；设置面板里的参数存在 DSH 的本地存储里，重装后仍在。

> 发布到 npm 后，插件页就能直接检查版本并显示「更新」按钮；在此之前，Git 安装以手动重装为准。

## 添加壁纸

把图片放进 **`~/.dsh/backgrounds/`**（Windows 是 `C:\Users\<你>\.dsh\backgrounds\`），面板里点「刷新」即可，**不用重启**。

支持 `.jpg` `.jpeg` `.png` `.webp` `.svg` `.gif` `.avif` `.bmp`（动图按静态帧显示）。

文件名按自然序排列（`2.jpg` 排在 `1.jpg` 后面，不是 `12.jpg` 后面）。

壁纸放在用户目录而不是插件目录，**重装或升级插件不会丢图**。从旧版本升级时，插件目录里已有的图片会在首次启动时自动迁移过去。

> 插件目录里的 `wallpapers/` 是浏览器能读到的镜像副本加一个生成的清单文件（`index.png`，内容是 JSON），由宿主进程自动维护，不要手动改。

## 已知限制

- 只有对话区域有壁纸
- 动图（GIF / 动画 WebP / APNG）按静态帧显示
- 资源 URL 的前缀在不同部署形态下可能不同，客户端会依次探测几种候选，全部失败时回退到内置的纯色占位图

## 开发

```bash
python make_client.py --placeholder            # 生成占位壁纸版本
python make_client.py <图片路径> --width 2730  # 内置一份真实壁纸作为兜底
python make_client.py --placeholder --pkg my-plugin-name
```

`make_client.py` 生成 `client.js`（客户端 bundle）。改代码请改 `make_client.py` 里的模板，不要直接改 `client.js`。

自检（Windows）：

```powershell
powershell -ExecutionPolicy Bypass -File build.ps1
```

会依次做语法检查、严格模式解析、加载冒烟测试。

调试读数：控制台执行 `localStorage.setItem('chatBgDebug','1')` 后刷新，测量信息走 `console.debug`。面板里的“时间轴诊断”会显示最近 8 次时间轴状态变化，用来判断是没有触发、被压缩还是被侧栏隐藏；不需要时取消勾选即可。`localStorage.removeItem('chatBgDebug')` 关闭控制台读数。

## 许可证

MIT。仓库内不包含任何第三方版权素材，占位壁纸由脚本生成。
