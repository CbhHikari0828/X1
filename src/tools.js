const definitions = [
  {
    id: 'word',
    keywords: 'docx convert files word document export print 文件 文档转换 输出 打印',
    en: {
      name: 'Word to PDF',
      description: 'Preview and save as PDF.',
      guide: 'Choose a DOCX file up to 30 MB. Open print preview and select “Save as PDF”. Check the fonts and page breaks before saving, especially for complex layouts.',
    },
    zh: {
      name: 'Word 转 PDF',
      description: '预览文档并另存为 PDF',
      guide: '选择 DOCX 文档（最大 30 MB）。打开打印预览，选择「另存为 PDF」，确认分页和字体后保存。复杂版式可能与原稿有差异。',
    },
  },
  {
    id: 'audio',
    keywords: 'recording transcribe media transcript speech to text subtitles captions audio video mp3 mp4 wav txt 录音 文案 提取 音频 音视频转写 语音 识别 听写 字幕',
    en: {
      name: 'Transcription',
      description: 'Convert audio or video to text.',
      guide: 'Choose an audio or video file up to 30 minutes and 150 MB, then select the spoken language. The browser transcribes the file on your device. Review the text, then copy it or download a TXT file.',
    },
    zh: {
      name: '音视频转文字',
      description: '转写语音，导出文稿',
      guide: '选择音频或视频（最长 30 分钟，最大 150 MB），再选择音轨语言。浏览器加载语音模型后在本机识别，校对后可复制或下载 TXT。',
    },
  },
  {
    id: 'web',
    keywords: 'scrape scraper crawl crawler extract web text web page site url http html 爬虫 抓取 提取 采集器 网站 文案',
    en: {
      name: 'Web extractor',
      description: 'Extract page text and links.',
      guide: 'Enter the URL of a public page you have permission to access. The local service reads one page up to 2 MB. Export the text and links separately. Content behind a login or loaded by scripts may be unavailable.',
    },
    zh: {
      name: '网页采集',
      description: '提取网页正文和链接',
      guide: '输入有权访问的公开网址，本机服务会读取单个网页（最大 2 MB）。可分别导出正文和链接。需登录或由脚本加载的内容可能无法获取。',
    },
  },
  {
    id: 'algorithms',
    keywords: 'algorithms visualization animation 算法讲解 题解 可视化 动画',
    en: {
      name: 'Algorithm Lab',
      description: 'Follow code step by step.',
      guide: 'Open an experiment to follow the diagram and code. Use Previous and Next in the JVM walkthrough, or play and pause the other experiments. Choose Present for a fullscreen view.',
    },
    zh: {
      name: '算法实验室',
      description: '跟着动画逐步读懂代码',
      guide: '从目录选择实验，结合图示和代码逐步查看。JVM 实验用「上一张」「下一张」翻页，其他实验可播放或暂停。点击右上角的「全屏演示」放大查看。',
    },
  },
]

// Store only stable IDs in favorites and history, and search both languages.
function catalog(locale) {
  return definitions.map(tool => ({
    id: tool.id,
    ...tool[locale],
    keywords: [tool.en.name, tool.zh.name, tool.en.description, tool.zh.description, tool.keywords]
      .join(' ').toLowerCase().replaceAll(' ', ''),
  }))
}

export const toolsByLocale = { en: catalog('en'), zh: catalog('zh') }
