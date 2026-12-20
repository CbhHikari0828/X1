# NewFac 个人工具箱

以 [Google Antigravity](https://antigravity.google/) 首页为视觉参考，使用 React、Vite 和 Canvas 实现。建议使用 Node.js 22.12 或更高版本，以及近期版本的 Chrome 或 Edge。

[动效演示](docs/motion.mp4) · [桌面预览](docs/desktop.png) · [手机预览](docs/mobile.png) · [算法实验室预览](docs/algorithm-lab.png)

## 在 Windows 上运行

在项目目录中打开 PowerShell。依赖已经装好时直接运行第二行。

```powershell
npm.cmd ci --ignore-scripts
npm.cmd run dev
```

打开终端显示的本地网址，通常为 http://127.0.0.1:5173/ 。按 Ctrl + K 搜索工具或算法题解。收藏、最近打开的工具名称和显示偏好保存在浏览器里，可以在「最近使用」里清空记录。

首次访问默认显示英文。点击顶部的「中文」或「EN」即可切换界面语言，刷新页面后保留选择。两种界面都能用中英文搜索。音视频转写的音轨语言独立选择，默认中文。

## 体验动效

首页的粒子散布在整个背景中。移动指针时，附近的彩色短线会弯转、向外扩散，远处的粒子继续缓慢漂移。按住鼠标左键拖动时跟随更紧。鼠标停稳约 0.18 秒后，附近粒子开始聚拢，无需点击。再次移动时，原来聚拢的粒子会在原处散开。手机上按住也能看到聚拢效果。指针离开首屏或手指松开后，动效缓缓回到中央。

滚动页面时，粒子层比文字移动得慢。悬停在工具卡片上可看到纸页、声波、地球和二叉树的变化。

首页和卡片动效自动跟随系统的「减少动态效果」设置。算法题解由读者手动播放或单步查看。

## 算法实验室

在 [All tools / 全部工具](http://127.0.0.1:5173/#tools) 中点击带橙色二叉树的「Algorithm Lab / 算法实验室」卡片，或从桌面端的 All tools 下拉菜单打开。桌面端使用宽弹窗，手机上全屏显示。点击右上角关闭按钮或按 Esc 可以回到原来的位置。也可以从「最近使用」再次打开实验室。

实验室内置二分查找、插入排序和用广度优先搜索求迷宫最短路径三篇题解，每篇有三组输入。点击播放、逐步前进和后退，或拖动进度条，图示、文字讲解和 JavaScript 代码高亮会同步更新。

切换题目后可以复制地址栏的链接，直接打开同一道题，例如 `#algorithms/shortest-path`。链接只记录题目。

### 添加自己的可视化题解

- **单文件 HTML**　将包含样式和脚本的 `.html` 文件放入 [src/algorithms/pages/](src/algorithms/pages/)，开发时刷新即可看到以文件名命名的题目。部署前重新构建。题解会随网站公开，打开时在允许脚本的独立沙箱中运行，无法读取主页面或本地存储。
- **独立 React 页面**　在 [src/algorithms/registry.js](src/algorithms/registry.js) 中导入组件，例如 `import MyLesson from './MyLesson'`，再向 `lessons` 数组添加下方对象。组件接收 `locale`（`en` 或 `zh`）和 `paused`（是否暂停动效）。每篇题解使用唯一且稳定的 `id`。

```js
{ id: 'merge-intervals', title: { en: 'Merge intervals', zh: '合并区间' }, View: MyLesson },
```

- **复用分步播放器**　参考 [arrayLessons.js](src/algorithms/arrayLessons.js) 中的二分查找，提供输入样例、代码和复杂度。用 `describe(input, locale)` 描述问题，用 `trace(input, locale)` 返回步骤数组。每步包含讲解标题 `title`、正文 `text`、从 1 开始的高亮行号数组 `lines` 和绘图数据。注册时指定 `Diagram` 组件，它会收到 `step`、`input`、`labels` 和 `locale`。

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
- `src/ParticleField.jsx` 绘制首屏粒子，`src/globeGeometry.js` 负责球面采样、旋转和透视投影，`src/globeMotion.js` 控制跟随、阻尼和扩散。`src/ToolScene.jsx` 绘制工具动画，`src/MotionCanvas.jsx` 按可见性调度绘制。入场和滚动效果见 `src/motion.css`，图标动画见 `src/ToolArt.jsx` 和 `src/tool-art.css`。
- `src/style.css` 和 `src/panel.css` 分别控制首页与弹窗。品牌标志和工具图标位于 `public/`。
- `server/extract.mjs` 处理网页采集。`vite.config.js` 为开发和本地构建预览挂载接口。
- `npm.cmd test` 运行粒子动效、算法题解、网页采集与双语测试。`npm.cmd run build` 生成构建产物，`npm.cmd run preview` 在本机预览构建结果。
