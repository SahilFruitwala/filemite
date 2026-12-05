import type { Messages } from './en';

export const de: Messages = {
  nav: {
    home: 'Startseite',
    main: 'Hauptnavigation',
    more: 'Mehr',
    skip: 'Zum Inhalt springen',
    blog: 'Blog',
    compare: 'Vergleich',
    about: 'Über uns',
    allTools: (count) => `Alle ${count}`,
  },
  sections: {
    image: {
      label: 'Bild',
      title: 'Bild-Tools',
      description:
        'Komprimiere, konvertiere, skaliere, beschneide, beschrifte und bereinige PNG, JPEG, WebP und HEIC.',
    },
    pdf: {
      label: 'PDF',
      title: 'PDF-Tools',
      description:
        'PDFs zusammenfügen, teilen, unterschreiben, kommentieren, schwärzen und komprimieren, komplett in deinem Browser.',
    },
    creator: {
      label: 'Creator',
      title: 'Creator-Tools',
      description: 'Erstelle Beiträge für Instagram und andere soziale Netzwerke: nahtlose Karussells und mehr.',
    },
  },
  processing: {
    browser: 'Läuft in deinem Browser, nichts wird hochgeladen',
    server: 'Wird im Arbeitsspeicher verarbeitet und nie gespeichert',
  },
  footer: {
    tagline:
      'Bilder werden im Arbeitsspeicher verarbeitet und nie gespeichert. PDFs verlassen dein Gerät nie.',
    about: 'Über uns',
    contact: 'Kontakt',
    blog: 'Blog',
    alternatives: 'Alternativen',
    privacy: 'Datenschutz',
    terms: 'Nutzungsbedingungen',
    pdfEngine: 'PDF-Engine von',
  },
  home: {
    stickers: {
      tools: (count) => `${count} Tools`,
      free: '100 % kostenlos',
      noSignup: 'ohne Anmeldung',
      nothingStored: 'nichts gespeichert',
    },
    headlineTop: 'PDF-Tools',
    headlineAccent: '& Bild-Tools.',
    lead: 'Bilder komprimieren, konvertieren und beschriften. PDFs zusammenfügen, unterschreiben, schwärzen und verkleinern. Kleine, fokussierte Tools, die jeweils eine Aufgabe richtig gut erledigen. Kostenlos, privat und so schnell, dass der Tee gar nicht erst fertig wird.',
    ctaImages: 'Bilder komprimieren',
    ctaPdf: 'PDFs zusammenfügen',
    toolsCount: (count) => `${String(count).padStart(2, '0')} Tools`,
    inBrowser: 'In deinem Browser',
    inMemory: 'Im Arbeitsspeicher',
    faqHeading: 'Fragen und Antworten',
    promises: {
      nothingStored: {
        title: 'Nichts wird gespeichert',
        text: 'Bilder werden im Arbeitsspeicher verarbeitet und verworfen, sobald du das Ergebnis hast. PDFs verlassen dein Gerät überhaupt nicht.',
      },
      noAccount: {
        title: 'Kein Konto, kein Wasserzeichen',
        text: 'Tool öffnen und loslegen. Keine Anmeldung, keine E-Mail, nichts auf deinen Dateien.',
      },
      fast: {
        title: 'Schnell für alle',
        text: (batch, size, perHour) =>
          `Fair-Use-Grenzen (${batch} Bilder pro Stapel, je ${size}, ${perHour} pro Stunde) halten die Server für alle Besucher flott.`,
      },
    },
  },
  guide: {
    howTo: (tool) => `So verwendest du: ${tool}`,
    faq: 'Häufig gestellte Fragen',
    more: (section) => `Weitere ${section}-Tools`,
  },
  language: { label: 'Sprache' },
  site: {
    tagline: 'Filemite PDF-Tools und Bild-Tools: privat und kostenlos.',
    description:
      'Filemite PDF-Tools und Bild-Tools: Bilder komprimieren, konvertieren, skalieren, beschneiden und beschriften; PDFs zusammenfügen, teilen, unterschreiben, schwärzen und komprimieren. Kostenlos, ohne Anmeldung, nichts wird gespeichert.',
    homeTitle: 'Filemite PDF-Tools & Bild-Tools: kostenlos, privat, ohne Anmeldung',
  },
};
