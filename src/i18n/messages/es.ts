import type { Messages } from './en';

export const es: Messages = {
  nav: {
    home: 'Inicio',
    main: 'Principal',
    more: 'Más',
    skip: 'Saltar al contenido',
    blog: 'Blog',
    compare: 'Comparar',
    about: 'Acerca de',
    allTools: (count) => `Las ${count}`,
  },
  sections: {
    image: {
      label: 'Imagen',
      title: 'Herramientas de imagen',
      description:
        'Comprime, convierte, redimensiona, recorta, anota y limpia PNG, JPEG, WebP y HEIC.',
    },
    pdf: {
      label: 'PDF',
      title: 'Herramientas de PDF',
      description:
        'Une, divide, firma, anota, censura y comprime PDF, todo dentro de tu navegador.',
    },
    creator: {
      label: 'Creador',
      title: 'Herramientas para creadores',
      description:
        'Crea publicaciones para Instagram y otras redes: carruseles continuos y mucho más.',
    },
  },
  processing: {
    browser: 'Se ejecuta en tu navegador: no se sube nada',
    server: 'Se procesa en memoria: nunca se guarda',
  },
  footer: {
    tagline:
      'Las imágenes se procesan en memoria y nunca se guardan. Los PDF nunca salen de tu dispositivo.',
    about: 'Acerca de',
    contact: 'Contacto',
    blog: 'Blog',
    alternatives: 'Alternativas',
    privacy: 'Privacidad',
    terms: 'Términos',
    pdfEngine: 'Motor de PDF de',
  },
  home: {
    stickers: { tools: (count) => `${count} herramientas`, free: '100 % gratis', noSignup: 'sin registro', nothingStored: 'nada se guarda' },
    headlineTop: 'Herramientas de PDF',
    headlineAccent: 'e imagen.',
    lead: 'Comprime, convierte y anota imágenes. Une, firma, censura y reduce PDF. Herramientas pequeñas y enfocadas que hacen un trabajo y lo hacen muy bien. Gratis, privadas y tan rápidas que no te dará tiempo a preparar un té.',
    ctaImages: 'Comprimir imágenes',
    ctaPdf: 'Unir PDF',
    toolsCount: (count) => `${String(count).padStart(2, '0')} herramientas`,
    inBrowser: 'En tu navegador',
    inMemory: 'En memoria',
    faqHeading: 'Preguntas y respuestas',
    promises: {
      nothingStored: { title: 'Nada se guarda', text: 'Las imágenes se procesan en memoria y se descartan en cuanto recibes el resultado. Los PDF nunca salen de tu dispositivo.' },
      noAccount: { title: 'Sin cuenta ni marca de agua', text: 'Abre una herramienta y úsala. Sin registro, sin correo, sin nada estampado en tus archivos.' },
      fast: { title: 'Rápido para todos', text: (batch, size, perHour) => `Unos límites de uso justo (${batch} imágenes por lote, ${size} cada una, ${perHour} por hora) mantienen los servidores ágiles para todos.` },
    },
  },
  guide: {
    howTo: (tool) => `Cómo usar: ${tool}`,
    faq: 'Preguntas frecuentes',
    more: (section) => `Más herramientas de ${section}`,
  },
  language: { label: 'Idioma' },
  site: {
    tagline: 'Herramientas de PDF e imagen de Filemite: privadas y gratuitas.',
    description:
      'Herramientas de PDF e imagen de Filemite: comprime, convierte, redimensiona, recorta y anota imágenes; une, divide, firma, censura y comprime PDF. Gratis, sin registro y sin guardar nada.',
    homeTitle: 'Herramientas de PDF e imagen de Filemite: gratis, privadas y sin registro',
  },
};
