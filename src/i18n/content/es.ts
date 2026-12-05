import type { ToolText } from '../index';

/** Spanish registry copy per tool. Longer guide copy (steps, FAQs) falls back to English for now. */
export const esTools: Record<string, ToolText> = {
  'image-compress': {
    title: 'Comprimir imágenes',
    shortTitle: 'Comprimir',
    description: 'Reduce el tamaño de archivos PNG, JPEG, WebP y HEIC sin pérdida de calidad visible.',
    seoTitle: 'Comprimir imágenes en línea: PNG, JPEG, WebP, HEIC',
    seoDescription:
      'Comprime hasta 10 imágenes a la vez. Ajustes inteligentes para PNG, JPEG y WebP, con soporte de HEIC. Se procesan en memoria y nunca se guardan.',
    emptyTitle: 'Suelta imágenes para comprimir',
    emptyDescription: 'Añade hasta 20 imágenes. Cada una se comprime en cuanto llega.',
  },
  'image-resize': {
    title: 'Redimensionar imagen',
    shortTitle: 'Redimensionar',
    description: 'Fija las dimensiones exactas o elige un ajuste para redes y web.',
    seoTitle: 'Redimensionar imagen en línea: píxeles exactos o ajustes',
    seoDescription:
      'Redimensiona imágenes a píxeles exactos o a formatos de redes sociales, con modos de cubrir, contener, rellenar y ajustar.',
    emptyTitle: 'Elige una imagen para redimensionar',
    emptyDescription: 'Después indica el tamaño que necesitas o elige un ajuste.',
  },
  'image-crop': {
    title: 'Recorte inteligente',
    shortTitle: 'Recortar',
    description: 'Recortes que entienden el contenido para formatos cuadrado, historia y vista previa de enlace.',
    seoTitle: 'Recorte inteligente: recorta imágenes según su contenido',
    seoDescription:
      'Encuentra el sujeto de una foto y recórtala automáticamente para Instagram cuadrado, historias y vistas previas de enlaces. Funciona en tu navegador.',
    emptyTitle: 'Elige una foto con un sujeto claro',
    emptyDescription: 'Encontraremos el punto focal y lo encuadraremos para cada formato.',
  },
  'image-rotate': {
    title: 'Girar y voltear imagen',
    shortTitle: 'Girar',
    description: 'Endereza una foto o dale la vuelta como un espejo y guárdala a resolución completa.',
    seoTitle: 'Girar y voltear imagen en línea: gratis, en tu navegador',
    seoDescription:
      'Gira fotos a izquierda o derecha y voltéalas en horizontal o vertical. Se guardan a resolución completa y nunca se suben: todo ocurre en tu navegador.',
    emptyTitle: 'Elige una imagen para girar',
    emptyDescription: 'Gírala, voltéala y guárdala a tamaño completo.',
  },
  'image-redact': {
    title: 'Difuminar y censurar imagen',
    shortTitle: 'Censurar',
    description: 'Oculta caras, nombres y números con un recuadro negro, pixelado o desenfoque.',
    seoTitle: 'Difuminar y censurar partes de una imagen: privado, en tu navegador',
    seoDescription:
      'Dibuja recuadros sobre caras, matrículas, nombres o números y ocúltalos con un bloque sólido, pixelado o desenfoque. La imagen nunca sale de tu dispositivo.',
    emptyTitle: 'Elige una imagen para censurar',
    emptyDescription: 'Después dibuja recuadros sobre lo que quieras ocultar.',
  },
  'image-watermark': {
    title: 'Añadir marca de agua',
    shortTitle: 'Marca de agua',
    description: 'Estampa texto o tu logotipo en una foto, una vez o repetido por toda la imagen.',
    seoTitle: 'Añadir marca de agua a fotos: texto o logotipo, en tu navegador',
    seoDescription:
      'Añade una marca de agua de texto o logotipo a tus imágenes. Elige tamaño, opacidad, posición y ángulo, o repítela por toda la imagen. Todo en tu navegador.',
    emptyTitle: 'Elige una imagen para la marca de agua',
    emptyDescription: 'Añade texto o un logotipo y colócalo donde quieras.',
  },
  'image-scrub': {
    title: 'Eliminar metadatos',
    shortTitle: 'Limpiar',
    description: 'Elimina EXIF, ubicación GPS y datos de la cámara antes de compartir.',
    seoTitle: 'Eliminar metadatos EXIF y GPS de fotos',
    seoDescription:
      'Elimina EXIF, ubicación GPS y datos de la cámara de tus fotos antes de compartirlas. Obtén una copia limpia en segundos.',
    emptyTitle: 'Elige una foto para limpiar',
    emptyDescription: 'Una copia segura para compartir está lista en cuanto se sube.',
  },
  'image-palette': {
    title: 'Paleta de colores',
    shortTitle: 'Paleta',
    description: 'Extrae los colores dominantes de cualquier imagen como códigos HEX.',
    seoTitle: 'Extraer una paleta de colores de una imagen',
    seoDescription:
      'Encuentra los colores dominantes de cualquier imagen y cópialos como HEX, RGB o HSL, o como variables CSS. Funciona en tu navegador.',
    emptyTitle: 'Elige una imagen',
    emptyDescription: 'Sus colores dominantes aparecen al instante; haz clic en uno para copiarlo.',
  },
  'image-favicon': {
    title: 'Generador de favicon',
    shortTitle: 'Favicon',
    description: 'Todos los tamaños de favicon, un icono Apple Touch y favicon.ico desde una sola imagen.',
    seoTitle: 'Generador de favicon: PNG, ICO e icono Apple Touch',
    seoDescription:
      'Genera favicons PNG de 16 a 256 px, un favicon.ico de varios tamaños y un icono Apple Touch a partir de una sola imagen.',
    emptyTitle: 'Elige un logotipo o icono cuadrado',
    emptyDescription: 'Un PNG con transparencia funciona mejor. Crearemos el conjunto completo.',
  },
  'image-convert': {
    title: 'Convertir formato de imagen',
    shortTitle: 'Convertir',
    description: 'Convierte HEIC, PNG, JPEG y WebP a JPG, PNG o WebP en un solo lote.',
    seoTitle: 'Convertir imágenes: HEIC a JPG, PNG a WebP y más',
    seoDescription:
      'Convierte HEIC a JPG, PNG a WebP, WebP a PNG y más. Hasta 10 imágenes a la vez con calidad completa, procesadas en memoria y nunca guardadas.',
    emptyTitle: 'Suelta imágenes para convertir',
    emptyDescription: 'HEIC de un iPhone, PNG, JPEG o WebP. Elige el formato después.',
  },
  'image-collage': {
    title: 'Creador de collages',
    shortTitle: 'Collage',
    description: 'Organiza fotos en una cuadrícula con espaciado, esquinas redondeadas y fondo.',
    seoTitle: 'Creador de collages de fotos: cuadrículas, espaciado y fondos',
    seoDescription:
      'Combina fotos en una sola imagen con cuadrículas, espaciado, esquinas redondeadas y color de fondo. Funciona en tu navegador: no se sube nada.',
    emptyTitle: 'Elige fotos para tu collage',
    emptyDescription: 'Añade de 2 a 12 fotos y elige un diseño.',
  },
  'image-gif': {
    title: 'Creador de GIF',
    shortTitle: 'GIF',
    description: 'Convierte un conjunto de imágenes en un GIF animado con el tiempo que elijas.',
    seoTitle: 'Creador de GIF: crea un GIF animado a partir de imágenes',
    seoDescription:
      'Crea un GIF animado a partir de varias imágenes. Reordena los fotogramas, ajusta velocidad y tamaño, y haz que se repita. Funciona en tu navegador.',
    emptyTitle: 'Elige los fotogramas de tu GIF',
    emptyDescription: 'Añade de 2 a 40 imágenes en el orden en que deben reproducirse.',
  },
  'image-passport': {
    title: 'Foto de pasaporte',
    shortTitle: 'Pasaporte',
    description: 'Recorta a los tamaños oficiales de pasaporte y documento de identidad y prepara una hoja lista para imprimir.',
    seoTitle: 'Foto de pasaporte: recorta al tamaño y crea la hoja de impresión',
    seoDescription:
      'Recorta una foto a los tamaños de pasaporte y documento de EE. UU., UE, Reino Unido, India y más a 300 ppp, y descarga una hoja 4×6 o A4 lista para imprimir. En tu navegador.',
    emptyTitle: 'Elige una foto de frente',
    emptyDescription: 'Fondo liso y claro, cabeza recta. Después elige país y tamaño.',
  },
  'image-beautify': {
    title: 'Embellecedor de capturas',
    shortTitle: 'Embellecer',
    description: 'Enmarca capturas con degradado, margen, esquinas redondeadas y una sombra suave.',
    seoTitle: 'Embellecedor de capturas: fondos, sombras y marcos',
    seoDescription:
      'Dale un acabado cuidado a tus capturas: fondo degradado, margen, esquinas redondeadas, sombra y barra de ventana opcional. Funciona en tu navegador.',
    emptyTitle: 'Elige una captura de pantalla',
    emptyDescription: 'La enmarcaremos con fondo, sombra y esquinas redondeadas.',
  },
  'image-annotate': {
    title: 'Anotar imagen',
    shortTitle: 'Anotar',
    description: 'Añade flechas, recuadros, texto y pasos numerados a capturas y fotos.',
    seoTitle: 'Anotar capturas: flechas, recuadros, texto y pasos',
    seoDescription:
      'Marca una captura o foto con flechas, rectángulos, resaltados, texto, pasos numerados y dibujo a mano alzada. Funciona en tu navegador: no se sube nada.',
    emptyTitle: 'Elige una imagen para anotar',
    emptyDescription: 'Después añade flechas, recuadros, texto y pasos numerados.',
  },
  'pdf-merge': {
    title: 'Unir PDF',
    shortTitle: 'Unir',
    description: 'Combina PDF en un solo archivo, en el orden que quieras. Se conservan los marcadores.',
    seoTitle: 'Unir archivos PDF: gratis, privado y en tu navegador',
    seoDescription:
      'Combina PDF en cualquier orden arrastrando y soltando. Se conservan los marcadores y puedes añadir uno por archivo. Los archivos nunca salen de tu dispositivo.',
    emptyTitle: 'Elige los PDF que quieres unir',
    emptyDescription: 'Añade dos o más archivos y arrástralos al orden que prefieras.',
  },
  'pdf-split': {
    title: 'Dividir PDF',
    shortTitle: 'Dividir',
    description: 'Corta un PDF en varios archivos: cada N páginas o justo donde elijas.',
    seoTitle: 'Dividir PDF: cada N páginas o por rangos',
    seoDescription:
      'Divide un PDF cada N páginas, por rangos personalizados o haciendo clic entre páginas. Funciona por completo en tu navegador.',
    emptyTitle: 'Elige un PDF para dividir',
    emptyDescription: 'Previsualiza cada página y córtalo en tantos archivos como necesites.',
  },
  'pdf-extract': {
    title: 'Extraer páginas',
    shortTitle: 'Extraer',
    description: 'Elige páginas para guardarlas como un nuevo PDF, o quita las que no quieras.',
    seoTitle: 'Extraer o eliminar páginas de un PDF',
    seoDescription:
      'Selecciona páginas para conservar o eliminar haciendo clic o escribiendo rangos como 1-3, 8, 10-z. Los archivos nunca salen de tu dispositivo.',
    emptyTitle: 'Elige un PDF del que extraer',
    emptyDescription: 'Haz clic en las páginas o escribe rangos como 1-3, 8, 10-z.',
  },
  'pdf-organize': {
    title: 'Girar y reordenar páginas',
    shortTitle: 'Organizar',
    description: 'Gira páginas y arrástralas a un nuevo orden. Nada sale de tu dispositivo.',
    seoTitle: 'Girar y reordenar páginas de PDF: gratis, en tu navegador',
    seoDescription:
      'Gira páginas sueltas o todo el documento y arrastra las páginas a un nuevo orden. Se conservan enlaces, formularios y marcadores. Los archivos nunca salen de tu dispositivo.',
    emptyTitle: 'Elige un PDF para organizar',
    emptyDescription: 'Previsualiza cada página y gírala o arrástrala al orden que quieras.',
  },
  'pdf-compress': {
    title: 'Comprimir PDF',
    shortTitle: 'Comprimir',
    description: 'Reduce el tamaño de los PDF manteniendo el texto nítido y con posibilidad de búsqueda.',
    seoTitle: 'Comprimir PDF: archivos más pequeños, texto nítido',
    seoDescription:
      'Reduce un PDF por nivel de calidad o hasta un tamaño objetivo. El texto sigue nítido y se puede buscar. Funciona por completo en tu navegador.',
    emptyTitle: 'Elige un PDF para comprimir',
    emptyDescription: 'Se recodifican las imágenes y se recortan las fuentes; el texto sigue nítido y seleccionable.',
  },
  'pdf-from-images': {
    title: 'Imágenes a PDF',
    shortTitle: 'Desde imágenes',
    description: 'Combina fotos y escaneos en un solo PDF: elige tamaño de página, márgenes y orden.',
    seoTitle: 'Imágenes a PDF: JPG, PNG y WebP en un solo PDF',
    seoDescription:
      'Convierte JPG, PNG, WebP y otras imágenes en un único PDF. Reordena páginas, elige A4, Carta o ajustar a la imagen, y define márgenes. Los archivos nunca salen de tu dispositivo.',
    emptyTitle: 'Elige imágenes para convertir en PDF',
    emptyDescription: 'Añade fotos o escaneos y arrástralos al orden de las páginas.',
  },
  'pdf-to-images': {
    title: 'PDF a imágenes',
    shortTitle: 'A imágenes',
    description: 'Guarda las páginas de un PDF como imágenes PNG o JPG nítidas, todas o solo las que elijas.',
    seoTitle: 'PDF a JPG y PNG: exporta páginas como imágenes',
    seoDescription:
      'Convierte páginas de PDF a PNG o JPG hasta 300 ppp. Exporta todas las páginas o un rango, en un ZIP. Funciona por completo en tu navegador.',
    emptyTitle: 'Elige un PDF para exportar',
    emptyDescription: 'Cada página se convierte en una imagen que puedes descargar.',
  },
  'pdf-sign': {
    title: 'Firmar PDF',
    shortTitle: 'Firmar',
    description: 'Dibuja, escribe o sube tu firma y colócala en cualquier lugar de la página.',
    seoTitle: 'Firmar PDF en línea: dibuja, escribe o sube tu firma',
    seoDescription:
      'Firma un PDF dibujando, escribiendo o subiendo tu firma; luego arrástrala a su sitio y cambia su tamaño. Tu documento nunca sale de tu dispositivo.',
    emptyTitle: 'Elige un PDF para firmar',
    emptyDescription: 'Crea tu firma y colócala en la página.',
  },
  'pdf-annotate': {
    title: 'Rellenar y anotar PDF',
    shortTitle: 'Anotar',
    description: 'Escribe en formularios, marca casillas, resalta y dibuja formas en cualquier PDF.',
    seoTitle: 'Rellenar y anotar PDF: texto, marcas y resaltados',
    seoDescription:
      'Añade texto, marcas, resaltados, rectángulos, elipses, flechas y líneas a un PDF. Rellena un formulario que no tiene campos. Funciona por completo en tu navegador.',
    emptyTitle: 'Elige un PDF para rellenar o anotar',
    emptyDescription: 'Haz clic para añadir texto y marcas; arrastra para resaltar o dibujar.',
  },
  'pdf-redact': {
    title: 'Censurar PDF',
    shortTitle: 'Censurar',
    description: 'Elimina de forma permanente el texto y las imágenes bajo recuadros negros, no solo los cubre.',
    seoTitle: 'Censurar PDF: elimina de forma permanente el texto sensible',
    seoDescription:
      'Dibuja recuadros sobre nombres, números e imágenes de un PDF y elimina para siempre lo que hay debajo. El texto se borra del archivo, no solo se oculta. En tu navegador.',
    emptyTitle: 'Elige un PDF para censurar',
    emptyDescription: 'Dibuja recuadros sobre lo que quieras ocultar. Se elimina del archivo para siempre.',
  },
  'creator-carousel': {
    title: 'Creador de carruseles continuos',
    shortTitle: 'Carrusel',
    description: 'Alinea fotos una junto a otra, o divide un panorama, en diapositivas de Instagram que fluyen entre sí.',
    seoTitle: 'Creador de carruseles continuos de Instagram: gratis, en tu navegador',
    seoDescription:
      'Crea un carrusel continuo de Instagram: divide un panorama o coloca fotos a lo largo de las diapositivas para que encajen al deslizar. Exporta diapositivas de 1080 px en orden. No se sube nada.',
    emptyTitle: 'Suelta las fotos de tu carrusel',
    emptyDescription: 'Varias fotos se colocan una junto a otra; una foto ancha se convierte en panorama.',
  },
};
