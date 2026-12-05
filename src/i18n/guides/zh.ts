import { formatBytes } from '@/lib/format';
import { IMAGES_PER_HOUR, MAX_IMAGE_BATCH, MAX_IMAGE_BYTES } from '@/lib/limits';
import type { Faq, ToolContent } from '@/lib/tool-content';
import type { ToolId } from '@/lib/tools';

const NO_UPLOAD = '不会。一切都在你的浏览器中运行，文件不会离开你的设备。';
const PDF_LOCAL = '不会。这在你的浏览器中运行，PDF 不会离开你的设备。';
const IN_MEMORY = `图片在服务器的内存中处理，你拿到结果后立即丢弃。它们不会被写入磁盘，也不会被保留。每批最多处理 ${MAX_IMAGE_BATCH} 张图片，每张 ${formatBytes(MAX_IMAGE_BYTES)}，每小时 ${IMAGES_PER_HOUR} 张。`;

export const zhGuides: Record<ToolId, ToolContent> = {
  'image-compress': {
    summary: `Filemite 免费压缩 PNG、JPEG、WebP 和 HEIC 图片，无需注册，没有水印。选择“最佳”“平衡”或“最小”，拖入最多 ${MAX_IMAGE_BATCH} 张图片，即可下载看起来一样但更小的文件。图片在内存中处理，绝不存储。`,
    steps: [
      '把图片拖到页面上，或从设备中选择。',
      '选择“最佳”“平衡”或“最小”，需要时更换输出格式，并查看压缩前后的大小。',
      '逐张下载压缩后的图片，或一起下载。',
    ],
    faqs: [
      {
        question: '如何在不损失画质的情况下缩小图片？',
        answer:
          '先用“平衡”级别并保留原格式，或改用 WebP 以获得更小的文件。Filemite 会显示原始大小和压缩后的大小，方便你选出看起来仍然满意的最小文件。',
      },
      {
        question: 'Filemite 会存储我的图片吗？',
        answer: `${formatBytes(MAX_IMAGE_BYTES)} 以内的图片在服务器的内存中处理，你拿到结果后立即丢弃。它们不会被写入磁盘，也不会被保留。更大的图片则在你的浏览器中压缩，不会被上传，但结果可能略大一些。每批最多可添加 ${MAX_IMAGE_BATCH} 张图片。`,
      },
      {
        question: '可以压缩 iPhone 的 HEIC 照片吗？',
        answer: '可以。HEIC 和 HEIF 文件都可作为输入。保留原格式时会输出为 JPEG，你也可以选择 WebP、JPEG 或 PNG。',
      },
    ],
  },
  'image-resize': {
    summary:
      'Filemite 免费将图片调整为精确的像素尺寸或现成的社交媒体预设。选择“填充”“包含”“适应”或“拉伸”，然后下载结果。图片在内存中处理，绝不存储。',
    steps: [
      '添加要调整大小的图片。',
      '输入宽度和高度，或选择预设，如方形、快拍、全高清、链接预览、缩略图或一半大小。',
      '选择图片的适应方式，然后下载调整后的文件。',
    ],
    faqs: [
      {
        question: '如何把图片调整为精确的像素尺寸？',
        answer:
          '输入所需的宽度和高度，并选择适应模式。“填充”会铺满画框并裁掉边缘，“包含”会把整张图片放进画框并用透明边距补齐，“拉伸”会忽略原始比例填满指定尺寸，“适应”会缩小图片使其在不加边距的情况下容纳进该尺寸。',
      },
      { question: '调整大小会上传我的图片吗？', answer: IN_MEMORY },
    ],
  },
  'image-crop': {
    summary:
      'Filemite 会找出照片的主体，并一次性为方形帖子、竖版帖子、快拍、链接预览和宽屏进行裁剪。它在你的浏览器中运行，因此照片不会被上传。',
    steps: [
      '添加一张照片。',
      '勾选你需要的格式：方形、竖版、快拍或短视频、链接预览，或宽屏。',
      '逐个下载裁剪结果，或打包成 ZIP 一起下载。',
    ],
    faqs: [
      {
        question: '智能裁剪是如何决定保留什么的？',
        answer: '它根据肤色、边缘和饱和度检测主体，并以主体为中心裁剪。裁剪结果不会被放大到超过原始照片的分辨率。',
      },
      { question: '裁剪时我的照片会被上传吗？', answer: NO_UPLOAD },
    ],
  },
  'image-rotate': {
    summary:
      'Filemite 可将照片向左或向右旋转，并水平或垂直翻转，然后以完整分辨率保存。它在你的浏览器中运行，因此照片不会被上传。',
    steps: ['添加一张照片。', '向左或向右旋转，或水平、垂直翻转。', '下载修正后的图片。'],
    faqs: [
      {
        question: '如何修正横着或倒过来的照片？',
        answer: '添加照片，按 90 度一步步旋转直到摆正，然后保存。保存的文件是真正旋转过的，所以在任何应用中看起来都是正的。',
      },
      {
        question: '旋转会降低照片的画质吗？',
        answer: `会以原格式的完整分辨率保存（GIF 和 AVIF 会变成 PNG）。${NO_UPLOAD}`,
      },
    ],
  },
  'image-redact': {
    summary:
      'Filemite 用实心方块、马赛克或模糊来遮住图片中的人脸、车牌、姓名和号码。在每个区域上画一个框，然后下载结果。它在你的浏览器中运行，因此图片不会离开你的设备。',
    steps: [
      '添加图片。',
      '在每个想隐藏的人脸、姓名或号码上画一个框。',
      '选择实心方块、马赛克或模糊，然后下载图片。',
    ],
    faqs: [
      {
        question: '如何模糊截图中的人脸或文字？',
        answer: '添加截图，在区域上画框，选择模糊，然后保存。对于敏感文字，实心黑块或强马赛克比轻微模糊更安全。',
      },
      { question: '为了隐藏部分内容，我的图片会被上传吗？', answer: NO_UPLOAD },
    ],
  },
  'image-watermark': {
    summary:
      'Filemite 可为照片添加文字或标志水印，可单个放置，也可平铺铺满整张图片。你可以控制大小、不透明度、位置和角度。它在你的浏览器中运行，因此不会上传任何内容。',
    steps: [
      '添加一张照片。',
      '输入文字或上传标志。',
      '设置大小、不透明度、位置和角度，然后下载带水印的图片。',
    ],
    faqs: [
      {
        question: '如何免费给照片添加水印？',
        answer: '添加照片，输入文字或上传标志，调整不透明度和位置，然后保存。Filemite 不会添加它自己的水印。',
      },
      {
        question: '可以把水印平铺到整张图片上吗？',
        answer: '可以。切换到平铺布局，即可让水印在图片上重复出现，并设置你想要的角度。',
      },
    ],
  },
  'image-scrub': {
    summary:
      'Filemite 会清除照片中的 EXIF 数据、GPS 位置和相机详情，让你分享照片时不会泄露拍摄地点。图片在内存中处理，绝不存储。',
    steps: ['添加要清理的照片。', '运行元数据清除。', '下载干净的副本。你的原图不会被改动。'],
    faqs: [
      {
        question: '如何删除照片中的位置信息？',
        answer: '把照片添加到 Filemite，然后下载清理后的副本。GPS 坐标、相机型号、时间戳和其他 EXIF 字段都会从新文件中清除。',
      },
      { question: 'Filemite 会保留我的照片吗？', answer: IN_MEMORY },
    ],
  },
  'image-palette': {
    summary:
      'Filemite 会找出任意图片中的主色，并让你把它们复制为 HEX、RGB 或 HSL 值，或 CSS 变量。它在你的浏览器中运行，因此图片不会被上传。',
    steps: [
      '添加一张图片。',
      '查看提取出的颜色。',
      '选择 HEX、RGB 或 HSL，复制单个颜色，或把整个调色板复制为 CSS 变量。',
    ],
    faqs: [
      {
        question: '如何获取图片中颜色的 HEX 代码？',
        answer: '添加图片，Filemite 会列出它的主色及其 HEX 代码。点击某个颜色即可复制。',
      },
      { question: '为了提取颜色，我的图片会被上传吗？', answer: NO_UPLOAD },
    ],
  },
  'image-favicon': {
    summary:
      'Filemite 可把一张图片变成一整套网站图标：16 到 256 像素的 PNG、多尺寸的 favicon.ico，以及 Apple Touch 图标。图片在内存中处理，绝不存储。',
    steps: ['添加方形的标志或图标图片。', '生成网站图标套装。', '下载文件并添加到你的网站。'],
    faqs: [
      {
        question: '网站图标需要哪些尺寸？',
        answer:
          '包含 16、32 和 48 像素图标的 favicon.ico 可覆盖各类浏览器，Apple Touch 图标则覆盖 iPhone 和 iPad 的主屏幕。Filemite 会一次性生成它们以及最大 256 像素的 PNG。',
      },
      { question: 'Filemite 会保留我的标志吗？', answer: IN_MEMORY },
    ],
  },
  'image-convert': {
    summary: `Filemite 可把 HEIC 转为 JPG、PNG 转为 WebP、WebP 转为 PNG 等，一次最多 ${MAX_IMAGE_BATCH} 张。图片在内存中处理，绝不存储。`,
    steps: [
      '添加你的图片。支持 HEIC、PNG、JPEG 和 WebP。',
      '选择 JPG、PNG 或 WebP 作为输出格式。',
      '下载转换后的图片。',
    ],
    faqs: [
      {
        question: '如何把 HEIC 转换为 JPG？',
        answer: '添加 HEIC 照片，选择 JPG 作为输出格式，然后下载转换后的文件。这适用于在 iPhone 上拍摄的照片。',
      },
      {
        question: '可以在哪些格式之间转换？',
        answer: '你可以把 HEIC、PNG、JPEG 和 WebP 转换为 JPG、PNG 或 WebP。',
      },
      { question: 'Filemite 会存储我的图片吗？', answer: IN_MEMORY },
    ],
  },
  'image-collage': {
    summary:
      'Filemite 可用网格、主图、行或列布局把照片合成一张图片，并可自选间距、圆角和背景色。它在你的浏览器中运行，因此不会上传任何内容。',
    steps: ['添加你的照片。', '选择布局，并调整间距、圆角和背景。', '下载拼图。'],
    faqs: [
      {
        question: '如何把多张照片放进一张图片？',
        answer: '添加照片，选择网格、主图、行或列布局，然后下载合成后的图片。',
      },
      { question: '制作拼图时我的照片会被上传吗？', answer: NO_UPLOAD },
    ],
  },
  'creator-carousel': {
    summary:
      'Filemite 可制作无缝的 Instagram 轮播图：把一张宽图切成等宽的页面，滑动时刚好对齐衔接。你可以把多张照片边对边并排摆放，让每张都从一页延伸到下一页，也可以拆分全景图，或自由摆放照片。它在你的浏览器中运行，因此不会上传任何内容。',
    steps: [
      '添加一张宽幅照片做全景图，或添加多张照片来排版。',
      '选择页数和页面形状，并拖动照片卡片调整顺序。',
      '下载带编号的页面，并按该顺序发布到 Instagram。',
    ],
    faqs: [
      {
        question: '什么是无缝轮播图？',
        answer:
          '这是一种各页相连成一张长图的轮播帖子。Instagram 会把各页边对边显示，所以横跨两页分界线的照片，在你从一页滑到下一页时看起来是连续的。',
      },
      {
        question: '页面是什么尺寸？',
        answer:
          '每页宽 1080 像素：4:5 为 1080 × 1350，3:4 为 1080 × 1440，方形为 1080 × 1080。同一条帖子中的所有页面使用相同的形状，因为 Instagram 会按第一页的形状裁剪所有页面。',
      },
      {
        question: '最多能做几页？',
        answer: '2 到 10 页。文件会按编号命名（carousel-01.jpg、carousel-02.jpg 等），方便你按正确顺序添加到 Instagram。',
      },
      { question: '我的照片会被上传吗？', answer: NO_UPLOAD },
    ],
  },
  'image-gif': {
    summary:
      'Filemite 可用一组图片制作动态 GIF。拖动帧调整顺序，设置速度和尺寸，并选择循环播放还是来回播放。可使用 2 到 40 张图片。它在你的浏览器中运行，因此不会上传任何内容。',
    steps: [
      '添加将作为帧的图片。',
      '拖动调整顺序，并设置延迟、尺寸（240、480 或 720 像素）和循环方式。',
      '下载 GIF。',
    ],
    faqs: [
      {
        question: '如何用照片制作 GIF？',
        answer: '按想要的顺序添加照片，设置帧与帧之间的延迟，然后下载动态 GIF。',
      },
      { question: '制作 GIF 时我的图片会被上传吗？', answer: NO_UPLOAD },
    ],
  },
  'image-passport': {
    summary:
      'Filemite 以 300 dpi 将照片裁剪为美国、欧盟、英国、印度、加拿大、澳大利亚、中国和日本的护照与证件尺寸，或自定义尺寸，然后排出可直接打印的 4×6、5×7 或 A4 版面。它在你的浏览器中运行，因此你的照片不会被上传。',
    steps: [
      '添加一张人像照片。',
      '选择国家或证件尺寸，然后拖动并缩放照片，让你的脸位于参考框中央。',
      '下载单张照片，或可直接打印的 4×6、5×7 或 A4 版面。',
    ],
    faqs: [
      {
        question: '如何在家制作护照照片？',
        answer:
          '在纯色背景前拍一张正面照，在 Filemite 中选择你的国家，调整裁剪，然后把版面打印在相纸上。请查看签发机构对背景和表情的要求。',
      },
      { question: '我的照片会被上传吗？', answer: NO_UPLOAD },
    ],
  },
  'image-beautify': {
    summary:
      'Filemite 可用渐变背景、边距、圆角、阴影和可选的窗口标题栏让截图更精致。它在你的浏览器中运行，因此不会上传任何内容。',
    steps: ['添加一张截图。', '选择背景、边距、圆角和阴影。', '下载加了边框的图片。'],
    faqs: [
      {
        question: '如何给截图添加背景？',
        answer: '添加截图，选择一个渐变，设置边距和圆角半径，然后下载新图片。',
      },
      { question: '我的截图会被上传吗？', answer: NO_UPLOAD },
    ],
  },
  'image-annotate': {
    summary:
      'Filemite 可用箭头、矩形、高亮、文字、编号步骤和手绘为截图和照片做标记。它在你的浏览器中运行，因此不会上传任何内容。',
    steps: ['添加一张截图或照片。', '选择工具，在图片上绘制或输入。', '下载标注后的图片。'],
    faqs: [
      {
        question: '如何给截图添加箭头和文字？',
        answer: '添加截图，选择箭头或文字工具，点击想放置的位置，然后下载结果。',
      },
      { question: '我的截图会被上传吗？', answer: NO_UPLOAD },
    ],
  },
  'pdf-merge': {
    summary:
      'Filemite 可按你选择的任意顺序把多个 PDF 合并为一个文件。书签会被保留，你还可以为每个文件添加一个书签。PDF 内的链接和表单域不会被带过去。文件在你的设备上处理，绝不上传。',
    steps: ['添加要合并的 PDF。', '拖动调整成你需要的顺序。', '下载合并后的 PDF。'],
    faqs: [
      {
        question: '如何免费合并 PDF 文件？',
        answer: '添加 PDF，拖动排好顺序，然后下载合并后的单个文件。无需注册，没有水印。',
      },
      {
        question: '合并后会保留链接和表单域吗？',
        answer:
          '合并会保留每个文件的书签，但 PDF 内的链接和可填写的表单域不会被带到合并后的文件中。如果需要，请在合并后再填写或添加链接。',
      },
      {
        question: '合并时我的 PDF 会被上传吗？',
        answer: '不会。合并在你的浏览器中运行，你的文档不会离开你的设备。',
      },
    ],
  },
  'pdf-split': {
    summary:
      'Filemite 可按每 N 页、自定义页码范围，或你在页面之间点击的位置来拆分 PDF。它在你的浏览器中运行，因此你的文档不会被上传。',
    steps: ['添加 PDF。', '选择拆分方式：每 N 页、自定义范围，或在页面之间拆分。', '下载新文件。'],
    faqs: [
      {
        question: '如何把 PDF 拆分成多个独立文件？',
        answer: '添加 PDF，并选择拆分规则，例如每 5 页，或 1-3, 4-8 这样的范围。然后下载结果。',
      },
      { question: '我的 PDF 会被上传吗？', answer: '不会。拆分在你的浏览器中运行，PDF 不会离开你的设备。' },
    ],
  },
  'pdf-extract': {
    summary:
      'Filemite 可把 PDF 中选定的页面另存为新文件，或删除你不想要的页面。可通过点击或输入范围来选择页面。它在你的浏览器中运行，因此你的文档不会被上传。',
    steps: [
      '添加 PDF。',
      '点击要保留或删除的页面，或输入 1-3, 8, 10-z 这样的范围。',
      '下载新的 PDF。',
    ],
    faqs: [
      {
        question: '如何删除 PDF 中的页面？',
        answer: '添加 PDF，选择要移除的页面，然后下载结果。原始文件不会被改动。',
      },
      { question: '我的 PDF 会被上传吗？', answer: PDF_LOCAL },
    ],
  },
  'pdf-organize': {
    summary:
      'Filemite 可旋转 PDF 的单页或整份文档，并让你拖动页面调整顺序。链接和表单域会被保留。它在你的浏览器中运行，因此你的文档不会被上传。',
    steps: ['添加 PDF。', '旋转页面并拖动成你想要的顺序。', '下载整理后的 PDF。'],
    faqs: [
      {
        question: '如何只旋转 PDF 的某一页？',
        answer: '添加 PDF，只旋转那一页，然后保存。你也可以一次旋转所有页面。',
      },
      { question: '我的 PDF 会被上传吗？', answer: PDF_LOCAL },
    ],
  },
  'pdf-compress': {
    summary:
      'Filemite 可按压缩级别或目标大小缩小 PDF，同时保持文字清晰且可搜索。它在你的浏览器中运行，因此你的文档不会被上传。',
    steps: [
      '添加 PDF。',
      '选择“轻度”“平衡”或“强力”，或输入目标大小。',
      '下载更小的 PDF，并查看节省的大小。',
    ],
    faqs: [
      {
        question: '如何缩小 PDF 的大小？',
        answer:
          '添加 PDF，选择“轻度”“平衡”或“强力”，或输入目标大小。Filemite 会重新压缩其中的图片，并让文字和矢量图形保持清晰且可搜索。',
      },
      {
        question: '在这里压缩机密 PDF 安全吗？',
        answer: '安全。压缩在你的浏览器中运行，合同、证件和其他敏感 PDF 都不会被上传。',
      },
    ],
  },
  'pdf-from-images': {
    summary:
      'Filemite 可把 JPG、PNG、WebP 等图片合成一个 PDF。可调整页面顺序，选择 A4、Letter 或适应图片大小，并设置边距。最多可添加 50 张图片。它在你的浏览器中运行，因此你的文件不会被上传。',
    steps: ['添加你的图片或扫描件。', '调整顺序，并选择页面大小和边距。', '下载 PDF。'],
    faqs: [
      {
        question: '如何把 JPG 转换为 PDF？',
        answer: '添加 JPG 文件，排好顺序，选择页面大小，然后下载一个 PDF。',
      },
      { question: '我的图片会被上传吗？', answer: NO_UPLOAD },
    ],
  },
  'pdf-to-images': {
    summary:
      'Filemite 可把 PDF 页面保存为最高 300 dpi 的 PNG 或 JPG 图片。可导出全部页面或某个范围，多页会打包成 ZIP。它在你的浏览器中运行，因此你的文档不会被上传。',
    steps: [
      '添加 PDF。',
      '选择 PNG 或 JPG、分辨率（72、150 或 300 dpi）以及要导出的页面。',
      '下载图片，导出多页时则下载 ZIP。',
    ],
    faqs: [
      {
        question: '如何把 PDF 转换为 JPG？',
        answer: '添加 PDF，选择 JPG，选定页面和分辨率，然后下载图片。多页会以 ZIP 形式提供。',
      },
      { question: '我的 PDF 会被上传吗？', answer: PDF_LOCAL },
    ],
  },
  'pdf-sign': {
    summary:
      'Filemite 可用你手写、输入或上传的签名来给 PDF 签名，你可以把签名拖到位并调整大小。你的文档不会被上传。',
    steps: ['添加 PDF。', '手写、输入或上传你的签名。', '把它拖到页面上，调整大小，然后下载已签名的 PDF。'],
    faqs: [
      {
        question: '如何不打印就给 PDF 签名？',
        answer: '添加 PDF，通过手写、输入或上传图片创建签名，把它放到页面上，然后下载已签名的文件。',
      },
      {
        question: '在这里给合同签名安全吗？',
        answer: '你的文档在浏览器中处理，绝不上传。请注意，这添加的是可见签名，而不是基于证书的数字签名。',
      },
    ],
  },
  'pdf-annotate': {
    summary:
      'Filemite 可为 PDF 添加文字、对勾、高亮、矩形、椭圆、箭头和线条，因此即使表单没有表单域，你也能填写。它在你的浏览器中运行，因此你的文档不会被上传。',
    steps: ['添加 PDF。', '选择工具，在页面上点击以输入或绘制。', '下载标注后的 PDF。'],
    faqs: [
      {
        question: '如何填写没有可填写字段的 PDF 表单？',
        answer: '添加 PDF，用文字工具在页面上每个答案所在的位置输入，用对勾工具勾选方框，然后保存。',
      },
      { question: '我的 PDF 会被上传吗？', answer: PDF_LOCAL },
    ],
  },
  'pdf-redact': {
    summary:
      'Filemite 会永久删除你在 PDF 上画的黑框下的文字和图片。内容是从文件中删除的，而不只是被盖住。它在你的浏览器中运行，因此你的文档不会被上传。',
    steps: [
      '添加 PDF。',
      '在要删除的姓名、号码或图片上画框。',
      '下载标记密文后的 PDF，被遮盖的内容已永久消失。',
    ],
    faqs: [
      {
        question: '如何正确地给 PDF 标记密文？',
        answer:
          '使用会删除框下内容的工具，而不是只在上面画一个形状。Filemite 会从文件中移除底层的文字和图片，使它们无法被复制或恢复。',
      },
      {
        question: '为什么黑色矩形不足以隐藏 PDF 中的文字？',
        answer: '画在上面的形状会让原始文字仍留在文件里，仍然可以被选中、复制或提取。真正的密文处理会把它删除。',
      },
      { question: '我的 PDF 会被上传吗？', answer: PDF_LOCAL },
    ],
  },
};

export const zhSiteFaqs: Faq[] = [
  {
    question: 'Filemite 是什么？',
    answer:
      'Filemite 是一个免费网站，提供小巧专注的图片和 PDF 工具：压缩、转换、调整大小、裁剪、涂黑和标注图片，以及合并、拆分、签名、标记密文和压缩 PDF。无需注册，没有水印。',
  },
  {
    question: 'Filemite 真的免费吗？',
    answer: '是的。所有工具都可免费使用，无需账号，Filemite 也不会给你的文件添加水印。',
  },
  {
    question: '我的文件会被上传或存储吗？',
    answer:
      'PDF 工具和大多数图片工具完全在你的浏览器中运行，这些文件不会离开你的设备。压缩、转换、调整大小、元数据清除和网站图标工具会在服务器的内存中处理图片，并立即丢弃。不会存储任何内容。',
  },
  {
    question: 'Filemite 适合处理敏感文档吗？',
    answer: 'PDF 工具（包括签名和标记密文）都在你的设备上运行，因此合同、证件和财务文档绝不会被上传。',
  },
  {
    question: '有文件大小限制吗？',
    answer: `每个 PDF 最大 250 MB。在服务器上运行的图片工具每批接受 ${MAX_IMAGE_BATCH} 张图片，每张 ${formatBytes(MAX_IMAGE_BYTES)}，每位访客每小时可处理 ${IMAGES_PER_HOUR} 张，以便让所有人都能获得流畅的服务。压缩工具会在你的浏览器中处理更大的图片。`,
  },
  {
    question: '源代码公开吗？',
    answer: '是的。Filemite 以 AGPL-3.0 许可证在 GitHub 上开源。',
  },
];
