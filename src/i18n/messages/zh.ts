import type { Messages } from './en';

export const zh: Messages = {
  nav: {
    home: '首页',
    main: '主导航',
    more: '更多',
    skip: '跳到正文',
    blog: '博客',
    compare: '对比',
    about: '关于',
    allTools: (count) => `全部 ${count} 个`,
  },
  sections: {
    image: {
      label: '图片',
      title: '图片工具',
      description: '压缩、转换、调整大小、裁剪、标注并清理 PNG、JPEG、WebP 和 HEIC 图片。',
    },
    pdf: {
      label: 'PDF',
      title: 'PDF 工具',
      description: '合并、拆分、签名、批注、标记密文和压缩 PDF，全程在浏览器中完成。',
    },
    creator: {
      label: '创作者',
      title: '创作者工具',
      description: '为 Instagram 等社交应用制作内容：无缝轮播图等。',
    },
  },
  processing: {
    browser: '在浏览器中运行，不会上传任何内容',
    server: '在内存中处理，绝不存储',
  },
  footer: {
    tagline: '图片在内存中处理，绝不存储。PDF 不会离开你的设备。',
    about: '关于',
    contact: '联系我们',
    blog: '博客',
    alternatives: '替代方案',
    privacy: '隐私',
    terms: '服务条款',
    pdfEngine: 'PDF 引擎：',
  },
  home: {
    stickers: {
      tools: (count) => `${count} 个工具`,
      free: '完全免费',
      noSignup: '无需注册',
      nothingStored: '不存储任何内容',
    },
    headlineTop: 'PDF 工具',
    headlineAccent: '与图片工具。',
    lead: '压缩、转换和标注图片。合并、签名、标记密文和瘦身 PDF。小巧专注的工具，每一个都把一件事做到极致。免费、私密，快到你来不及泡茶。',
    ctaImages: '压缩图片',
    ctaPdf: '合并 PDF',
    toolsCount: (count) => `${String(count).padStart(2, '0')} 个工具`,
    inBrowser: '在浏览器中',
    inMemory: '在内存中',
    faqHeading: '常见问题',
    promises: {
      nothingStored: {
        title: '不存储任何内容',
        text: '图片在内存中处理，你拿到结果后立即丢弃。PDF 完全不会离开你的设备。',
      },
      noAccount: {
        title: '无需账号，没有水印',
        text: '打开工具就能用。无需注册，无需邮箱，文件上不会被加任何标记。',
      },
      fast: {
        title: '人人都快',
        text: (batch, size, perHour) =>
          `合理使用限制（每批 ${batch} 张图片，每张 ${size}，每小时 ${perHour} 张）让服务器对所有访客都保持流畅。`,
      },
    },
  },
  guide: {
    howTo: (tool) => `如何使用${tool}`,
    faq: '常见问题',
    more: (section) => `更多${section}工具`,
  },
  language: { label: '语言' },
  site: {
    tagline: 'Filemite PDF 工具和图片工具：私密且免费。',
    description:
      'Filemite PDF 工具和图片工具：压缩、转换、调整大小、裁剪和标注图片；合并、拆分、签名、标记密文和压缩 PDF。免费，无需注册，不存储任何内容。',
    homeTitle: 'Filemite PDF 工具和图片工具：免费、私密、无需注册',
  },
};
