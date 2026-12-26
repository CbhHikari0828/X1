# NewFac 个人工具箱

以 [Google Antigravity](https://antigravity.google/) 首页为视觉参考，使用 React、Vite 和 Canvas 实现。建议使用 Node.js 22.12 或更高版本，以及近期版本的 Chrome 或 Edge。

[动效演示](docs/motion.mp4) · [桌面预览](docs/desktop.png) · [手机预览](docs/mobile.png) · [实验目录](docs/algorithm-lab.png) · [实验详情](docs/algorithm-detail.png)

## 在 Windows 上运行

在项目目录中打开 PowerShell。依赖已经装好时直接运行第二行。

```powershell
npm.cmd ci --ignore-scripts
npm.cmd run dev
```

打开终端显示的本地网址，通常为 http://127.0.0.1:5173/ 。按 Ctrl + K 搜索工具或算法题解。顶部的「My tools / 我的工具」包含「收藏」和「最近使用」，有使用记录但没有收藏时会直接显示最近使用。收藏、使用记录和显示偏好保存在浏览器里，可在「最近使用」里清空记录。各工具的使用指南在页脚。

首次访问默认显示英文。点击顶部的「中文」或「EN」即可切换界面语言，刷新页面后保留选择。两种界面都能用中英文搜索。音视频转写的音轨语言独立选择，默认中文。

站点界面统一使用小米 [MiSans](https://hyperos.mi.com/font/zh/) 显示中文，正文使用 Regular，标题和主要按钮使用 Medium。英文和数字沿用 DM Sans，代码保留等宽排版。中文字体随应用构建，浏览器按页面所需字符加载本地字体分片。[查看中文首页](docs/home-zh.png) · [查看中文实验目录](docs/algorithm-lab-zh.png)

## 体验动效

首页的粒子散布在整个背景中。移动指针时，附近的彩色短线会弯转、向外扩散，远处的粒子继续缓慢漂移。按住鼠标左键拖动时跟随更紧。鼠标停稳约 0.15 秒后，附近粒子开始分层聚拢，无需点击。再次移动时，原来聚拢的粒子会在原处散开。手机上按住也能看到聚拢效果。指针离开首屏或手指松开后，动效缓缓回到中央。

滚动页面时，粒子层比文字移动得慢。指针移入工具卡片时，封面模型会稍微靠近并随指针转动，移开后逐渐停下。支持视图过渡的浏览器会从封面展开工具界面，切换明暗主题时从按钮位置向外扩散。

首页默认展示四张工具卡，工具超过四个时可切换网格和列表。前三张卡支持收藏，鼠标悬停或键盘聚焦时会显示星标。已收藏的星标和触屏上的星标始终可见。

首页和卡片动效自动跟随系统的「减少动态效果」设置。算法题解由读者手动播放或单步查看。

## 算法实验室

在 [All tools / 全部工具](http://127.0.0.1:5173/#tools) 中点击带橙色二叉树的「Algorithm Lab / 算法实验室」卡片，进入[实验目录](http://127.0.0.1:5173/#algorithms)。可以用中文或英文搜索，点击卡片进入独立的实验页。发布第 9 个实验时目录会自动显示分类筛选。目录每次显示最多 20 个新条目，点击底部的「加载更多」继续浏览。

在实验页点击左上角「返回实验目录」或使用浏览器后退，可以回到先前的筛选结果和浏览位置。目录左上角的「返回全部工具」会回到首页工具区。

实验室内置 JVM 运行原理、二分查找、插入排序和用广度优先搜索求迷宫最短路径四项实验。JVM 实验采用手动翻页。后三项各有三组输入，支持播放、单步前进和后退，也可拖动进度条。

点击实验页右上角的「全屏演示」可隐藏网站导航和延伸阅读。按 Esc 或点击退出按钮，返回原来的进度。浏览器限制全屏时，演示区会铺满当前窗口。

打开实验后可以复制地址栏的链接，直接打开同一道题，例如 `#algorithms/shortest-path`。链接只记录题目。

### JVM 运行原理

[打开实验](http://127.0.0.1:5173/#algorithms/jvm) · [中文动画演示](docs/jvm-demo.mp4) · [查看调用栈](docs/jvm-stack.png) · [查看垃圾回收](docs/jvm-gc.png)

37 张双语幻灯片从编译和类加载开始，接着跟踪 Demo 类的 23 条字节码，最后用两个独立示例说明可达性分析与 HotSpot 分层编译。点击「上一张」「下一张」，或按左右方向键、Page Up / Page Down 翻页。触屏上可在图示区左右滑动，窄屏可用下拉菜单切换章节。

桌面默认展开代码，手机和全屏演示默认收起。点击「查看代码」并切换到「字节码」后，点击指令即可定位到执行后的状态。章节旁的「实验参数」可调整实参和静态引用。

- 琥珀色标出当前步骤涉及的代码和数据。第 17 张展示了静态字段 `Demo.bias` 的值 2 如何进入操作数栈。
- 将 `add(5)` 调为 `add(-3)`，比较实参、字节偏移和输出。每次调整都按当前参数重算整个示例，保留所在步骤。
- 在垃圾回收章节切换「保留静态引用」，观察存活的 Demo 类能否通过 `saved` 继续访问数组。额外的 A、B、C、D 对象只用于演示标记清除算法。
- 浏览器按示例模拟执行，省略标准库内部步骤。GC 和 JIT 动画展示可能的机制，实际运行时机取决于 JVM 和工作负载。要在本机复现，复制源码保存为 `Demo.java`，运行 `javac -g Demo.java`、`javap -c -v Demo`、`java Demo`。

### 添加自己的可视化题解

- **单文件 HTML**　将包含样式和脚本的 `.html` 文件放入 [src/algorithms/pages/](src/algorithms/pages/)，开发时刷新即可看到以文件名命名的题目。部署前重新构建。题解会随网站公开，打开时在允许脚本的独立沙箱中运行，无法读取主页面或本地存储。
- **独立 React 页面**　在 [src/algorithms/registry.js](src/algorithms/registry.js) 的 `createCatalog([...])` 中添加下方对象。示例中的 `MyLesson.jsx` 默认导出一个 React 组件，打开条目时才加载。组件接收 `locale`（`en` 或 `zh`）、`paused`（是否暂停动效）和 `presenting`（是否正在全屏演示）。每篇题解使用唯一且稳定的 `id`。

```js
{
  id: 'merge-intervals',
  title: { en: 'Merge intervals', zh: '合并区间' },
  topic: { en: 'Sorting', zh: '排序' },
  summary: { en: 'Sort intervals and merge overlaps.', zh: '将区间排序，依次合并重叠部分。' },
  load: () => import('./MyLesson').then(module => ({ View: module.default })),
},
```

- **复用分步播放器**　参考 [arrayLessons.js](src/algorithms/arrayLessons.js) 中的二分查找，提供输入样例、代码和复杂度。用 `describe(input, locale)` 描述问题，用 `trace(input, locale)` 返回步骤数组。每步包含讲解标题 `title`、正文 `text`、从 1 开始的高亮行号数组 `lines` 和绘图数据。注册时指定 `Diagram` 组件，它会收到 `step`、`input`、`labels` 和 `locale`。

实验随网站一起构建发布。分类和简介为可选项，未分类的实验归入「其他」。注册条目设置 `published: false` 可从目录、站内搜索和页面路由中隐藏，但文件仍可能进入构建产物。请勿在站点源码中存放私密草稿。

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
