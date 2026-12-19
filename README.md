# NewFac 个人工具箱

以 [Google Antigravity](https://antigravity.google/) 首页为视觉参考，使用 React、Vite 和 Canvas 实现。建议使用 Node.js 22.12 或更高版本，以及近期版本的 Chrome 或 Edge。

[动效演示](docs/motion.mp4) · [桌面预览](docs/desktop.png) · [手机预览](docs/mobile.png)

## 在 Windows 上运行

在项目目录中打开 PowerShell。依赖已经装好时直接运行第二行。

```powershell
npm.cmd ci --ignore-scripts
npm.cmd run dev
```

打开终端显示的本地网址，通常为 http://127.0.0.1:5173/ 。按 Ctrl + K 搜索工具。收藏、最近打开的工具名称和显示偏好保存在浏览器里，可以在「最近使用」里清空记录。

首次访问默认显示英文。点击顶部的「中文」或「EN」即可切换界面语言，刷新页面后保留选择。两种界面都能用中英文搜索。音视频转写的音轨语言独立选择，默认中文。

## 体验动效

首页的球心随指针移动。快速移动时，粒子向外散开，外圈稍晚跟上。鼠标停稳约 0.18 秒后，附近的彩色短线开始向指针聚拢，无需点击。再次移动时，聚拢的粒子会自然散开。手机上按住也能看到聚拢效果。指针离开首屏或手指松开后，球体缓缓回到中央。

滚动页面时，粒子层比文字移动得慢。悬停在工具卡片上可看到纸页、声波和地球的变化。

默认跟随系统的「减少动态效果」设置。首屏右下角和页脚均可暂停或播放，手动选择会保存在当前浏览器。

## 工具和限制

| 工具 | 输入 | 输出 |
| --- | --- | --- |
| Word 转 PDF | DOCX，最大 30 MB | 选择「准备 PDF」并打开打印预览。目标打印机选「另存为 PDF」。浏览器渲染复杂字体、表格和分页可能有差异。 |
| 音视频转文字 | 浏览器可解码的音视频，最大 150 MB、30 分钟 | 选择中文或英语，校对后复制或下载 TXT。较长的文件需要更多内存和计算时间。 |
| 网页采集 | 一个允许访问的公开 HTTP 或 HTTPS 网页，默认端口 | 分别查看和导出静态正文、去重链接。单页最多 2 MB、500 条链接，超时 12 秒。不执行页面脚本。 |

文档和音视频在本机浏览器中处理。语音识别通过 Web Worker 运行，首次使用才加载 WASM 和约 44 MB 的 [Whisper Tiny 量化模型](https://huggingface.co/onnx-community/whisper-tiny)，模型已放在 `public/models/onnx-community/whisper-tiny/`。保留该目录即可离线转写。

网页采集会把所填网址发送给本机 Node 服务，由它访问目标页面。请避免在网址中包含私密参数。此项目按个人本机使用设计。直接上传 `dist/` 到静态托管服务时，需另行部署 `POST /api/extract` 接口。

## 开发和检查

- `src/main.jsx` 负责导航、首页、搜索和收藏。工具元数据位于 `src/tools.js`，操作面板位于 `src/ToolPanel.jsx`。
- `src/strings.js` 和 `src/toolMessages.js` 分别保存界面与工具流程的中英文文案。网页采集请求通过 `X-NewFac-Locale` 指定错误提示语言。
- `src/ParticleField.jsx` 绘制首屏粒子，`src/globeMotion.js` 控制球心和外圈的阻尼、旋转和扩散。`src/ToolScene.jsx` 绘制工具动画，`src/MotionCanvas.jsx` 按可见性调度绘制。入场和滚动效果见 `src/motion.css`，图标动画见 `src/ToolArt.jsx` 和 `src/tool-art.css`。
- `src/style.css` 和 `src/panel.css` 分别控制首页与弹窗。品牌标志和工具图标位于 `public/`。
- `server/extract.mjs` 处理网页采集。`vite.config.js` 为开发和本地构建预览挂载接口。
- `npm.cmd test` 运行粒子动效、网页采集与双语测试。`npm.cmd run build` 生成构建产物，`npm.cmd run preview` 在本机预览构建结果。
