import type { Messages } from './en';

export const ja: Messages = {
  nav: {
    home: 'ホーム',
    main: 'メイン',
    more: 'その他',
    skip: 'コンテンツへスキップ',
    blog: 'ブログ',
    compare: '比較',
    about: '概要',
    allTools: (count) => `全${count}件`,
  },
  sections: {
    image: {
      label: '画像',
      title: '画像ツール',
      description: 'PNG・JPEG・WebP・HEIC の圧縮、変換、サイズ変更、切り抜き、注釈付け、クリーンアップ。',
    },
    pdf: {
      label: 'PDF',
      title: 'PDFツール',
      description: 'PDFの結合、分割、署名、注釈、墨消し、圧縮をすべてブラウザ上で。',
    },
    creator: {
      label: 'クリエイター',
      title: 'クリエイターツール',
      description: 'Instagram などのSNS向け投稿づくり。つながるカルーセルなど。',
    },
  },
  processing: {
    browser: 'ブラウザ内で処理。アップロードされません',
    server: 'メモリ上で処理。保存されません',
  },
  footer: {
    tagline: '画像はメモリ上で処理され、保存されません。PDFは端末の外に出ません。',
    about: '概要',
    contact: 'お問い合わせ',
    blog: 'ブログ',
    alternatives: '代替サービス',
    privacy: 'プライバシー',
    terms: '利用規約',
    pdfEngine: 'PDFエンジン:',
  },
  home: {
    stickers: {
      tools: (count) => `${count}ツール`,
      free: '完全無料',
      noSignup: '登録不要',
      nothingStored: '保存なし',
    },
    headlineTop: 'PDFツールと',
    headlineAccent: '画像ツール。',
    lead: '画像の圧縮・変換・注釈付け。PDFの結合・署名・墨消し・軽量化。ひとつの仕事をしっかりこなす、小さくて的を絞ったツールです。無料で、プライバシーに配慮し、お茶を淹れる間もないほど高速。',
    ctaImages: '画像を圧縮',
    ctaPdf: 'PDFを結合',
    toolsCount: (count) => `${String(count).padStart(2, '0')}ツール`,
    inBrowser: 'ブラウザ内',
    inMemory: 'メモリ上',
    faqHeading: 'よくある質問',
    promises: {
      nothingStored: {
        title: '何も保存しません',
        text: '画像はメモリ上で処理され、結果を受け取った時点で破棄されます。PDFは端末の外に出ることがありません。',
      },
      noAccount: {
        title: 'アカウント不要、透かしなし',
        text: 'ツールを開いてすぐ使えます。登録もメールも不要で、ファイルに何も刻印されません。',
      },
      fast: {
        title: 'みんなにとって高速',
        text: (batch, size, perHour) =>
          `フェアユースの制限(1回${batch}枚、1枚あたり${size}、1時間に${perHour}枚)で、すべての訪問者にとってサーバーを快適に保ちます。`,
      },
    },
  },
  guide: {
    howTo: (tool) => `${tool}の使い方`,
    faq: 'よくある質問',
    more: (section) => `その他の${section}ツール`,
  },
  language: { label: '言語' },
  site: {
    tagline: 'Filemite のPDFツールと画像ツール。プライベートで無料。',
    description:
      'Filemite のPDFツールと画像ツール。画像の圧縮・変換・サイズ変更・切り抜き・注釈付け、PDFの結合・分割・署名・墨消し・圧縮に対応。無料、登録不要、何も保存しません。',
    homeTitle: 'Filemite PDFツール&画像ツール:無料・プライベート・登録不要',
  },
};
