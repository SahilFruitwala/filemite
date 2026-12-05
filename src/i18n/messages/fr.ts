import type { Messages } from './en';

export const fr: Messages = {
  nav: {
    home: 'Accueil',
    main: 'Principal',
    more: 'Plus',
    skip: 'Aller au contenu',
    blog: 'Blog',
    compare: 'Comparer',
    about: 'À propos',
    allTools: (count) => `Les ${count}`,
  },
  sections: {
    image: {
      label: 'Image',
      title: "Outils d'image",
      description:
        'Compressez, convertissez, redimensionnez, recadrez, annotez et nettoyez vos PNG, JPEG, WebP et HEIC.',
    },
    pdf: {
      label: 'PDF',
      title: 'Outils PDF',
      description:
        'Fusionnez, divisez, signez, annotez, caviardez et compressez des PDF, entièrement dans votre navigateur.',
    },
    creator: {
      label: 'Créateur',
      title: 'Outils pour créateurs',
      description: "Créez des publications pour Instagram et d'autres réseaux : carrousels continus et plus encore.",
    },
  },
  processing: {
    browser: "S'exécute dans votre navigateur : rien n'est envoyé",
    server: 'Traité en mémoire : jamais stocké',
  },
  footer: {
    tagline:
      'Les images sont traitées en mémoire et jamais stockées. Les PDF ne quittent jamais votre appareil.',
    about: 'À propos',
    contact: 'Contact',
    blog: 'Blog',
    alternatives: 'Alternatives',
    privacy: 'Confidentialité',
    terms: "Conditions d'utilisation",
    pdfEngine: 'Moteur PDF de',
  },
  home: {
    stickers: {
      tools: (count) => `${count} outils`,
      free: '100 % gratuit',
      noSignup: 'sans inscription',
      nothingStored: 'rien de stocké',
    },
    headlineTop: 'Outils PDF',
    headlineAccent: '& outils d’image.',
    lead: "Compressez, convertissez et annotez vos images. Fusionnez, signez, caviardez et réduisez vos PDF. De petits outils ciblés qui font une seule chose, et la font très bien. Gratuits, privés et si rapides que vous n'aurez pas le temps de préparer un thé.",
    ctaImages: 'Compresser des images',
    ctaPdf: 'Fusionner des PDF',
    toolsCount: (count) => `${String(count).padStart(2, '0')} outils`,
    inBrowser: 'Dans votre navigateur',
    inMemory: 'En mémoire',
    faqHeading: 'Questions et réponses',
    promises: {
      nothingStored: {
        title: 'Rien n’est stocké',
        text: 'Les images sont traitées en mémoire et supprimées dès que vous récupérez le résultat. Les PDF ne quittent jamais votre appareil.',
      },
      noAccount: {
        title: 'Sans compte, sans filigrane',
        text: 'Ouvrez un outil et utilisez-le. Pas d’inscription, pas d’e-mail, rien d’ajouté à vos fichiers.',
      },
      fast: {
        title: 'Rapide pour tous',
        text: (batch, size, perHour) =>
          `Des limites d’usage raisonnable (${batch} images par lot, ${size} chacune, ${perHour} par heure) gardent les serveurs réactifs pour tous les visiteurs.`,
      },
    },
  },
  guide: {
    howTo: (tool) => `Comment utiliser : ${tool}`,
    faq: 'Questions fréquentes',
    more: (section) => `Plus d’outils ${section}`,
  },
  language: { label: 'Langue' },
  site: {
    tagline: "Outils PDF et outils d'image Filemite : privés et gratuits.",
    description:
      "Outils PDF et outils d'image Filemite : compressez, convertissez, redimensionnez, recadrez et annotez des images ; fusionnez, divisez, signez, caviardez et compressez des PDF. Gratuit, sans inscription, rien n'est stocké.",
    homeTitle: "Outils PDF et outils d'image Filemite : gratuits, privés, sans inscription",
  },
};
