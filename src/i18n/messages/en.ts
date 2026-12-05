/** UI strings for the site chrome and home page. English is the source of truth. */
export const en = {
  nav: {
    home: 'Home',
    main: 'Main',
    more: 'More',
    skip: 'Skip to content',
    blog: 'Blog',
    compare: 'Compare',
    about: 'About',
    allTools: (count: number) => `All ${count}`,
  },
  sections: {
    image: {
      label: 'Image',
      title: 'Image tools',
      description:
        'Compress, convert, resize, crop, annotate and clean up PNG, JPEG, WebP and HEIC.',
    },
    pdf: {
      label: 'PDF',
      title: 'PDF tools',
      description:
        'Merge, split, sign, annotate, redact and compress PDFs — entirely in your browser.',
    },
    creator: {
      label: 'Creator',
      title: 'Creator tools',
      description: 'Make posts for Instagram and other social apps — seamless carousels and more.',
    },
  },
  processing: {
    browser: 'Runs in your browser — nothing is uploaded',
    server: 'Processed in memory — never stored',
  },
  footer: {
    tagline: 'Images are processed in memory and never stored. PDFs never leave your device.',
    about: 'About',
    contact: 'Contact',
    blog: 'Blog',
    alternatives: 'Alternatives',
    privacy: 'Privacy',
    terms: 'Terms',
    pdfEngine: 'PDF engine by',
  },
  home: {
    stickers: { tools: (count: number) => `${count} tools`, free: '100% free', noSignup: 'no sign-up', nothingStored: 'nothing stored' },
    headlineTop: 'Filemite PDF tools',
    headlineAccent: '& image tools.',
    lead: "Compress, convert and mark up images. Merge, sign, redact and shrink PDFs. Small, focused tools that each do one job really well. Free, private, and fast enough that you'll forget to make tea.",
    ctaImages: 'Compress images',
    ctaPdf: 'Merge PDFs',
    toolsCount: (count: number) => `${String(count).padStart(2, '0')} tools`,
    inBrowser: 'In your browser',
    inMemory: 'In memory',
    faqHeading: 'Questions, answered',
    promises: {
      nothingStored: { title: 'Nothing is stored', text: 'Images are processed in memory and discarded the moment you get the result. PDFs never leave your device at all.' },
      noAccount: { title: 'No account, no watermark', text: 'Open a tool and use it. No sign-up, no email, nothing stamped on your files.' },
      fast: { title: 'Fast for everyone', text: (batch: number, size: string, perHour: number) => `Fair-use limits — ${batch} images per batch, ${size} each, ${perHour} an hour — keep the servers quick for every visitor.` },
    },
  },
  guide: {
    howTo: (tool: string) => `How to use ${tool.toLowerCase()}`,
    faq: 'Frequently asked questions',
    more: (section: string) => `More ${section} tools`,
  },
  language: { label: 'Language' },
  site: {
    tagline: 'Filemite PDF tools and image tools — private and free.',
    description:
      'Filemite PDF tools and image tools: compress, convert, resize, crop and annotate images; merge, split, sign, redact and compress PDFs. Free, no sign-up, nothing stored.',
    homeTitle: 'Filemite PDF Tools & Image Tools — Free, Private, No Sign-Up',
  },
};

export type Messages = typeof en;
