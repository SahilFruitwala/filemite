import { formatBytes } from '@/lib/format';
import { IMAGES_PER_HOUR, MAX_IMAGE_BATCH, MAX_IMAGE_BYTES } from '@/lib/limits';
import type { Faq, ToolContent } from '@/lib/tool-content';
import type { ToolId } from '@/lib/tools';

const NO_UPLOAD = 'No. Todo se ejecuta en tu navegador, así que el archivo nunca sale de tu dispositivo.';
const PDF_LOCAL = 'No. Esto se ejecuta en tu navegador y el PDF nunca sale de tu dispositivo.';
const IN_MEMORY = `Las imágenes se procesan en memoria en el servidor y se descartan en cuanto tienes el resultado. Nunca se escriben en disco ni se conservan. Puedes procesar hasta ${MAX_IMAGE_BATCH} imágenes por lote, de ${formatBytes(MAX_IMAGE_BYTES)} cada una, y ${IMAGES_PER_HOUR} por hora.`;

export const esGuides: Record<ToolId, ToolContent> = {
  'image-compress': {
    summary: `Filemite comprime imágenes PNG, JPEG, WebP y HEIC gratis, sin registro y sin marca de agua. Elige Mejor, Equilibrado o Más pequeño, suelta hasta ${MAX_IMAGE_BATCH} imágenes y descarga archivos más ligeros que se ven igual. Las imágenes se procesan en memoria y nunca se guardan.`,
    steps: [
      'Suelta tus imágenes en la página o elígelas desde tu dispositivo.',
      'Elige Mejor, Equilibrado o Más pequeño, cambia el formato de salida si quieres y comprueba el tamaño antes y después.',
      'Descarga cada imagen comprimida, o todas juntas.',
    ],
    faqs: [
      {
        question: '¿Cómo reduzco el tamaño de una imagen sin perder calidad?',
        answer:
          'Empieza con el nivel Equilibrado y conserva el formato original, o cambia a WebP para obtener archivos más pequeños. Filemite muestra el tamaño original y el comprimido para que elijas el archivo más pequeño que siga viéndose bien.',
      },
      {
        question: '¿Filemite guarda mis imágenes?',
        answer: `Las imágenes de hasta ${formatBytes(MAX_IMAGE_BYTES)} se procesan en memoria en el servidor y se descartan en cuanto tienes el resultado. Nunca se escriben en disco ni se conservan. Las imágenes más grandes se comprimen en tu navegador y nunca se suben, aunque el resultado puede ser algo mayor. Puedes añadir hasta ${MAX_IMAGE_BATCH} imágenes por lote.`,
      },
      {
        question: '¿Puedo comprimir fotos HEIC de mi iPhone?',
        answer:
          'Sí. Se aceptan archivos HEIC y HEIF como entrada. Si conservas el formato original, salen como JPEG, o puedes elegir WebP, JPEG o PNG.',
      },
    ],
  },
  'image-resize': {
    summary:
      'Filemite redimensiona imágenes a dimensiones exactas en píxeles o a formatos listos para redes sociales, gratis. Elige Cubrir, Contener, Ajustar o Estirar y descarga el resultado. Las imágenes se procesan en memoria y nunca se guardan.',
    steps: [
      'Añade la imagen que quieres redimensionar.',
      'Introduce un ancho y un alto, o elige un ajuste como Cuadrado, Historia, Full HD, Vista previa de enlace, Miniatura o Mitad del tamaño.',
      'Elige cómo debe encajar la imagen y descarga el archivo redimensionado.',
    ],
    faqs: [
      {
        question: '¿Cómo redimensiono una imagen a un tamaño exacto en píxeles?',
        answer:
          'Introduce el ancho y el alto que necesitas y elige un modo de ajuste. Cubrir rellena el marco y recorta los bordes, Contener muestra toda la imagen dentro del marco con relleno transparente, Estirar llena el tamaño exacto ignorando la forma original, y Ajustar reduce la imagen para que quepa en el tamaño sin relleno.',
      },
      { question: '¿Redimensionar sube mi imagen?', answer: IN_MEMORY },
    ],
  },
  'image-crop': {
    summary:
      'Filemite encuentra el sujeto de una foto y la recorta de una vez para publicaciones cuadradas, verticales, historias, vistas previas de enlace y panorámicas. Se ejecuta en tu navegador, así que la foto nunca se sube.',
    steps: [
      'Añade una foto.',
      'Marca los formatos que necesitas: cuadrado, vertical, historia o reel, vista previa de enlace o panorámico.',
      'Descarga los recortes uno a uno, o todos en un ZIP.',
    ],
    faqs: [
      {
        question: '¿Cómo decide el recorte inteligente qué conservar?',
        answer:
          'Detecta el sujeto a partir de los tonos de piel, los bordes y la saturación, y centra cada recorte en él. Los recortes nunca se amplían por encima de la resolución de la foto original.',
      },
      { question: '¿Se sube mi foto cuando la recorto?', answer: NO_UPLOAD },
    ],
  },
  'image-rotate': {
    summary:
      'Filemite gira fotos a izquierda o derecha y las voltea en horizontal o vertical, y luego las guarda a resolución completa. Se ejecuta en tu navegador, así que la foto nunca se sube.',
    steps: [
      'Añade una foto.',
      'Gírala a izquierda o derecha, o voltéala en horizontal o vertical.',
      'Descarga la imagen corregida.',
    ],
    faqs: [
      {
        question: '¿Cómo arreglo una foto que está de lado o boca abajo?',
        answer:
          'Añade la foto, gírala en pasos de 90 grados hasta que quede derecha y guárdala. El archivo guardado está girado de verdad, así que se ve bien en todas las aplicaciones.',
      },
      {
        question: '¿Girar reduce la calidad de mi foto?',
        answer: `Se guarda a resolución completa en el formato original (GIF y AVIF pasan a PNG). ${NO_UPLOAD}`,
      },
    ],
  },
  'image-redact': {
    summary:
      'Filemite oculta caras, matrículas, nombres y números en una imagen con un bloque sólido, pixelado o desenfoque. Dibuja un recuadro sobre cada zona y descarga el resultado. Se ejecuta en tu navegador, así que la imagen nunca sale de tu dispositivo.',
    steps: [
      'Añade la imagen.',
      'Dibuja un recuadro sobre cada cara, nombre o número que quieras ocultar.',
      'Elige un bloque sólido, pixelado o desenfoque y descarga la imagen.',
    ],
    faqs: [
      {
        question: '¿Cómo difumino una cara o un texto en una captura de pantalla?',
        answer:
          'Añade la captura, dibuja un recuadro sobre la zona, elige desenfoque y guarda. Para texto sensible, un bloque negro sólido o un pixelado fuerte es más seguro que un desenfoque ligero.',
      },
      { question: '¿Se sube mi imagen para ocultar partes de ella?', answer: NO_UPLOAD },
    ],
  },
  'image-watermark': {
    summary:
      'Filemite añade una marca de agua de texto o logotipo a tus fotos, una vez o repetida por toda la imagen. Controlas el tamaño, la opacidad, la posición y el ángulo. Se ejecuta en tu navegador, así que no se sube nada.',
    steps: [
      'Añade una foto.',
      'Escribe tu texto o sube un logotipo.',
      'Ajusta el tamaño, la opacidad, la posición y el ángulo, y descarga la imagen con marca de agua.',
    ],
    faqs: [
      {
        question: '¿Cómo añado una marca de agua a una foto gratis?',
        answer:
          'Añade la foto, escribe un texto o sube un logotipo, ajusta la opacidad y la posición, y guarda. Filemite no añade su propia marca de agua.',
      },
      {
        question: '¿Puedo repetir una marca de agua por toda la imagen?',
        answer: 'Sí. Cambia a un diseño en mosaico para repetir la marca de agua por la imagen y elige el ángulo que quieras.',
      },
    ],
  },
  'image-scrub': {
    summary:
      'Filemite elimina los datos EXIF, la ubicación GPS y los detalles de la cámara de tus fotos para que puedas compartirlas sin revelar dónde se tomaron. Las imágenes se procesan en memoria y nunca se guardan.',
    steps: [
      'Añade las fotos que quieres limpiar.',
      'Ejecuta la eliminación de metadatos.',
      'Descarga las copias limpias. Tus originales no se modifican.',
    ],
    faqs: [
      {
        question: '¿Cómo elimino los datos de ubicación de una foto?',
        answer:
          'Añade la foto a Filemite y descarga la copia limpia. Las coordenadas GPS, el modelo de cámara, las marcas de tiempo y otros campos EXIF se eliminan del archivo nuevo.',
      },
      { question: '¿Filemite conserva mis fotos?', answer: IN_MEMORY },
    ],
  },
  'image-palette': {
    summary:
      'Filemite encuentra los colores dominantes de cualquier imagen y te deja copiarlos como valores HEX, RGB o HSL, o como variables CSS. Se ejecuta en tu navegador, así que la imagen nunca se sube.',
    steps: [
      'Añade una imagen.',
      'Revisa los colores extraídos.',
      'Elige HEX, RGB o HSL y copia un solo color o toda la paleta como variables CSS.',
    ],
    faqs: [
      {
        question: '¿Cómo obtengo los códigos HEX de los colores de una imagen?',
        answer: 'Añade la imagen y Filemite muestra sus colores dominantes con sus códigos HEX. Haz clic en un color para copiarlo.',
      },
      { question: '¿Se sube mi imagen para encontrar sus colores?', answer: NO_UPLOAD },
    ],
  },
  'image-favicon': {
    summary:
      'Filemite convierte una imagen en un conjunto completo de favicons: PNG de 16 a 256 píxeles, un favicon.ico de varios tamaños y un icono Apple Touch. Las imágenes se procesan en memoria y nunca se guardan.',
    steps: [
      'Añade un logotipo o icono cuadrado.',
      'Genera el conjunto de favicons.',
      'Descarga los archivos y añádelos a tu sitio.',
    ],
    faqs: [
      {
        question: '¿Qué tamaños necesita un favicon?',
        answer:
          'Un favicon.ico con iconos de 16, 32 y 48 píxeles cubre los navegadores, y un icono Apple Touch cubre las pantallas de inicio de iPhone y iPad. Filemite crea estos y PNG de hasta 256 píxeles de una sola vez.',
      },
      { question: '¿Filemite conserva mi logotipo?', answer: IN_MEMORY },
    ],
  },
  'image-convert': {
    summary: `Filemite convierte HEIC a JPG, PNG a WebP, WebP a PNG y más, hasta ${MAX_IMAGE_BATCH} imágenes a la vez. Las imágenes se procesan en memoria y nunca se guardan.`,
    steps: [
      'Añade tus imágenes. Se aceptan HEIC, PNG, JPEG y WebP.',
      'Elige JPG, PNG o WebP como formato de salida.',
      'Descarga las imágenes convertidas.',
    ],
    faqs: [
      {
        question: '¿Cómo convierto HEIC a JPG?',
        answer:
          'Añade las fotos HEIC, elige JPG como formato de salida y descarga los archivos convertidos. Funciona con fotos tomadas en un iPhone.',
      },
      {
        question: '¿Entre qué formatos puedo convertir?',
        answer: 'Puedes convertir HEIC, PNG, JPEG y WebP a JPG, PNG o WebP.',
      },
      { question: '¿Filemite guarda mis imágenes?', answer: IN_MEMORY },
    ],
  },
  'image-collage': {
    summary:
      'Filemite combina fotos en una sola imagen con un diseño de cuadrícula, destacado, fila o columna, con el espaciado, las esquinas redondeadas y el color de fondo que elijas. Se ejecuta en tu navegador, así que no se sube nada.',
    steps: [
      'Añade tus fotos.',
      'Elige un diseño y ajusta el espaciado, las esquinas y el fondo.',
      'Descarga el collage.',
    ],
    faqs: [
      {
        question: '¿Cómo junto varias fotos en una sola imagen?',
        answer: 'Añade las fotos, elige un diseño de cuadrícula, destacado, fila o columna y descarga la imagen combinada.',
      },
      { question: '¿Se suben mis fotos para hacer un collage?', answer: NO_UPLOAD },
    ],
  },
  'creator-carousel': {
    summary:
      'Filemite crea carruseles continuos de Instagram: una imagen ancha cortada en diapositivas iguales que encajan exactamente al deslizar. Coloca varias fotos una junto a otra, de borde a borde, para que cada una pase de una diapositiva a la siguiente; divide un panorama o coloca las fotos libremente. Se ejecuta en tu navegador, así que no se sube nada.',
    steps: [
      'Añade una foto ancha para un panorama, o varias fotos para organizar.',
      'Elige el número de diapositivas y su forma, y arrastra las tarjetas de fotos al orden que quieras.',
      'Descarga las diapositivas numeradas y publícalas en Instagram en ese orden.',
    ],
    faqs: [
      {
        question: '¿Qué es un carrusel continuo?',
        answer:
          'Es una publicación en carrusel cuyas diapositivas se unen en una sola imagen larga. Instagram muestra las diapositivas de borde a borde, así que una foto colocada sobre el corte entre dos diapositivas se ve continua al deslizar de una a otra.',
      },
      {
        question: '¿Qué tamaño tienen las diapositivas?',
        answer:
          'Cada diapositiva mide 1080 píxeles de ancho: 1080 × 1350 para 4:5, 1080 × 1440 para 3:4 o 1080 × 1080 para cuadrado. Todas las diapositivas de una publicación usan la misma forma, porque Instagram recorta todas según la forma de la primera.',
      },
      {
        question: '¿Cuántas diapositivas puedo hacer?',
        answer:
          'De 2 a 10. Los archivos están numerados (carousel-01.jpg, carousel-02.jpg y así sucesivamente) para que puedas añadirlos a Instagram en el orden correcto.',
      },
      { question: '¿Se suben mis fotos?', answer: NO_UPLOAD },
    ],
  },
  'image-gif': {
    summary:
      'Filemite crea un GIF animado a partir de un conjunto de imágenes. Arrastra los fotogramas para ordenarlos, ajusta la velocidad y el tamaño, y elige si se repite o va y vuelve. Puedes usar de 2 a 40 imágenes. Se ejecuta en tu navegador, así que no se sube nada.',
    steps: [
      'Añade las imágenes que serán tus fotogramas.',
      'Arrástralas para ordenarlas y ajusta el retardo, el tamaño (240, 480 o 720 píxeles) y la repetición.',
      'Descarga el GIF.',
    ],
    faqs: [
      {
        question: '¿Cómo hago un GIF a partir de fotos?',
        answer: 'Añade las fotos en el orden que quieras, ajusta el retardo entre fotogramas y descarga el GIF animado.',
      },
      { question: '¿Se suben mis imágenes para hacer el GIF?', answer: NO_UPLOAD },
    ],
  },
  'image-passport': {
    summary:
      'Filemite recorta una foto a los tamaños de pasaporte y documento de identidad de EE. UU., la UE, el Reino Unido, India, Canadá, Australia, China y Japón, o a un tamaño personalizado, a 300 ppp, y luego prepara una hoja de 4×6, 5×7 o A4 lista para imprimir. Se ejecuta en tu navegador, así que tu foto nunca se sube.',
    steps: [
      'Añade una foto de retrato.',
      'Elige el país o el tamaño del documento, y arrastra y amplía la foto para centrar tu cara en la guía.',
      'Descarga la foto individual o una hoja de 4×6, 5×7 o A4 lista para imprimir.',
    ],
    faqs: [
      {
        question: '¿Cómo hago una foto de pasaporte en casa?',
        answer:
          'Haz una foto de frente sobre un fondo liso, elige tu país en Filemite, ajusta el recorte e imprime la hoja en papel fotográfico. Consulta las normas de tu autoridad emisora sobre el fondo y la expresión.',
      },
      { question: '¿Se sube mi foto?', answer: NO_UPLOAD },
    ],
  },
  'image-beautify': {
    summary:
      'Filemite da un acabado cuidado a tus capturas con un fondo degradado, margen, esquinas redondeadas, sombra y una barra de ventana opcional. Se ejecuta en tu navegador, así que no se sube nada.',
    steps: [
      'Añade una captura de pantalla.',
      'Elige un fondo, el margen, las esquinas y la sombra.',
      'Descarga la imagen enmarcada.',
    ],
    faqs: [
      {
        question: '¿Cómo añado un fondo a una captura de pantalla?',
        answer: 'Añade la captura, elige un degradado, ajusta el margen y el radio de las esquinas, y descarga la nueva imagen.',
      },
      { question: '¿Se sube mi captura?', answer: NO_UPLOAD },
    ],
  },
  'image-annotate': {
    summary:
      'Filemite marca capturas y fotos con flechas, rectángulos, resaltados, texto, pasos numerados y dibujo a mano alzada. Se ejecuta en tu navegador, así que no se sube nada.',
    steps: [
      'Añade una captura de pantalla o una foto.',
      'Elige una herramienta y dibuja o escribe sobre la imagen.',
      'Descarga la imagen anotada.',
    ],
    faqs: [
      {
        question: '¿Cómo añado flechas y texto a una captura de pantalla?',
        answer: 'Añade la captura, elige la herramienta de flecha o de texto, haz clic donde lo quieras y descarga el resultado.',
      },
      { question: '¿Se sube mi captura?', answer: NO_UPLOAD },
    ],
  },
  'pdf-merge': {
    summary:
      'Filemite une PDF en un solo archivo, en el orden que elijas. Se conservan los marcadores y puedes añadir uno por archivo. Los enlaces y los campos de formulario de los PDF no se trasladan. Los archivos se procesan en tu dispositivo y nunca se suben.',
    steps: ['Añade los PDF que quieres combinar.', 'Arrástralos al orden que necesites.', 'Descarga el PDF unido.'],
    faqs: [
      {
        question: '¿Cómo combino archivos PDF gratis?',
        answer: 'Añade los PDF, arrástralos al orden y descarga un solo archivo unido. No hay registro ni marca de agua.',
      },
      {
        question: '¿Al unir se conservan los enlaces y los campos de formulario?',
        answer:
          'Al unir se conservan los marcadores de cada archivo, pero los enlaces y los campos de formulario rellenables de los PDF no pasan al archivo unido. Si los necesitas, rellena o enlaza el PDF unido después.',
      },
      {
        question: '¿Se suben mis PDF cuando los uno?',
        answer: 'No. Unir se ejecuta en tu navegador, así que tus documentos nunca salen de tu dispositivo.',
      },
    ],
  },
  'pdf-split': {
    summary:
      'Filemite divide un PDF cada N páginas, por rangos de páginas personalizados o donde hagas clic entre páginas. Se ejecuta en tu navegador, así que tu documento nunca se sube.',
    steps: [
      'Añade el PDF.',
      'Elige cómo dividirlo: cada N páginas, por rangos personalizados o entre páginas.',
      'Descarga los archivos nuevos.',
    ],
    faqs: [
      {
        question: '¿Cómo divido un PDF en archivos separados?',
        answer: 'Añade el PDF y elige una regla de división, como cada 5 páginas o rangos como 1-3, 4-8. Luego descarga los resultados.',
      },
      { question: '¿Se sube mi PDF?', answer: 'No. Dividir se ejecuta en tu navegador y el PDF nunca sale de tu dispositivo.' },
    ],
  },
  'pdf-extract': {
    summary:
      'Filemite guarda páginas seleccionadas de un PDF como un archivo nuevo, o elimina las páginas que no quieres. Selecciona páginas haciendo clic o escribiendo rangos. Se ejecuta en tu navegador, así que tu documento nunca se sube.',
    steps: [
      'Añade el PDF.',
      'Haz clic en las páginas que quieres conservar o eliminar, o escribe rangos como 1-3, 8, 10-z.',
      'Descarga el PDF nuevo.',
    ],
    faqs: [
      {
        question: '¿Cómo elimino páginas de un PDF?',
        answer: 'Añade el PDF, selecciona las páginas que quieres quitar y descarga el resultado. El archivo original no se modifica.',
      },
      { question: '¿Se sube mi PDF?', answer: PDF_LOCAL },
    ],
  },
  'pdf-organize': {
    summary:
      'Filemite gira páginas sueltas de un PDF o el documento entero y te deja arrastrar las páginas a un nuevo orden. Se conservan los enlaces y los campos de formulario. Se ejecuta en tu navegador, así que tu documento nunca se sube.',
    steps: [
      'Añade el PDF.',
      'Gira las páginas y arrástralas al orden que quieras.',
      'Descarga el PDF reorganizado.',
    ],
    faqs: [
      {
        question: '¿Cómo giro una sola página de un PDF?',
        answer: 'Añade el PDF, gira solo esa página y guarda. También puedes girar todas las páginas a la vez.',
      },
      { question: '¿Se sube mi PDF?', answer: PDF_LOCAL },
    ],
  },
  'pdf-compress': {
    summary:
      'Filemite reduce el tamaño de los PDF por nivel de compresión o hasta un tamaño objetivo, manteniendo el texto nítido y con posibilidad de búsqueda. Se ejecuta en tu navegador, así que tu documento nunca se sube.',
    steps: [
      'Añade el PDF.',
      'Elige Ligera, Equilibrada o Fuerte, o introduce un tamaño objetivo.',
      'Descarga el PDF más pequeño y comprueba el tamaño ahorrado.',
    ],
    faqs: [
      {
        question: '¿Cómo reduzco el tamaño de un PDF?',
        answer:
          'Añade el PDF y elige Ligera, Equilibrada o Fuerte, o introduce un tamaño objetivo. Filemite vuelve a comprimir las imágenes del interior y mantiene el texto y los gráficos vectoriales nítidos y con posibilidad de búsqueda.',
      },
      {
        question: '¿Es seguro comprimir aquí un PDF confidencial?',
        answer: 'Sí. La compresión se ejecuta en tu navegador, así que los contratos, los documentos de identidad y otros PDF sensibles nunca se suben.',
      },
    ],
  },
  'pdf-from-images': {
    summary:
      'Filemite convierte JPG, PNG, WebP y otras imágenes en un único PDF. Reordena las páginas, elige A4, Carta o ajustar a la imagen, y define los márgenes. Puedes añadir hasta 50 imágenes. Se ejecuta en tu navegador, así que tus archivos nunca se suben.',
    steps: [
      'Añade tus imágenes o escaneos.',
      'Reordénalos y elige el tamaño de página y los márgenes.',
      'Descarga el PDF.',
    ],
    faqs: [
      {
        question: '¿Cómo convierto JPG a PDF?',
        answer: 'Añade los archivos JPG, colócalos en orden, elige un tamaño de página y descarga un único PDF.',
      },
      { question: '¿Se suben mis imágenes?', answer: NO_UPLOAD },
    ],
  },
  'pdf-to-images': {
    summary:
      'Filemite guarda las páginas de un PDF como imágenes PNG o JPG de hasta 300 ppp. Exporta todas las páginas o un rango; varias páginas llegan en un ZIP. Se ejecuta en tu navegador, así que tu documento nunca se sube.',
    steps: [
      'Añade el PDF.',
      'Elige PNG o JPG, la resolución (72, 150 o 300 ppp) y qué páginas exportar.',
      'Descarga la imagen, o un ZIP si exportas varias páginas.',
    ],
    faqs: [
      {
        question: '¿Cómo convierto un PDF a JPG?',
        answer: 'Añade el PDF, elige JPG, selecciona las páginas y la resolución, y descarga las imágenes. Varias páginas llegan en un ZIP.',
      },
      { question: '¿Se sube mi PDF?', answer: PDF_LOCAL },
    ],
  },
  'pdf-sign': {
    summary:
      'Filemite firma un PDF con una firma que dibujas, escribes o subes, y que luego arrastras a su sitio y cambias de tamaño. Tu documento nunca se sube.',
    steps: [
      'Añade el PDF.',
      'Dibuja, escribe o sube tu firma.',
      'Arrástrala a la página, cambia su tamaño y descarga el PDF firmado.',
    ],
    faqs: [
      {
        question: '¿Cómo firmo un PDF sin imprimirlo?',
        answer:
          'Añade el PDF, crea tu firma dibujando, escribiendo o subiendo una imagen, colócala en la página y descarga el archivo firmado.',
      },
      {
        question: '¿Es seguro firmar aquí un contrato?',
        answer:
          'Tu documento se procesa en tu navegador y nunca se sube. Ten en cuenta que esto añade una firma visual y no es una firma digital basada en certificado.',
      },
    ],
  },
  'pdf-annotate': {
    summary:
      'Filemite añade texto, marcas, resaltados, rectángulos, elipses, flechas y líneas a un PDF, para que puedas rellenar un formulario aunque no tenga campos. Se ejecuta en tu navegador, así que tu documento nunca se sube.',
    steps: [
      'Añade el PDF.',
      'Elige una herramienta y haz clic en la página para escribir o dibujar.',
      'Descarga el PDF anotado.',
    ],
    faqs: [
      {
        question: '¿Cómo relleno un formulario PDF que no tiene campos rellenables?',
        answer:
          'Añade el PDF, usa la herramienta de texto para escribir en la página donde va cada respuesta, marca las casillas con la herramienta de marca y guarda.',
      },
      { question: '¿Se sube mi PDF?', answer: PDF_LOCAL },
    ],
  },
  'pdf-redact': {
    summary:
      'Filemite elimina de forma permanente el texto y las imágenes bajo los recuadros negros que dibujas en un PDF. El contenido se borra del archivo, no solo se cubre. Se ejecuta en tu navegador, así que tu documento nunca se sube.',
    steps: [
      'Añade el PDF.',
      'Dibuja recuadros sobre los nombres, números o imágenes que quieras quitar.',
      'Descarga el PDF censurado, donde el contenido cubierto ha desaparecido para siempre.',
    ],
    faqs: [
      {
        question: '¿Cómo censuro un PDF correctamente?',
        answer:
          'Usa una herramienta que elimine el contenido bajo el recuadro en lugar de dibujar una forma encima. Filemite quita del archivo el texto y las imágenes subyacentes, de modo que no se pueden copiar ni recuperar.',
      },
      {
        question: '¿Por qué un rectángulo negro no basta para ocultar texto en un PDF?',
        answer:
          'Una forma dibujada encima deja el texto original en el archivo, donde todavía se puede seleccionar, copiar o extraer. La censura real lo elimina.',
      },
      { question: '¿Se sube mi PDF?', answer: PDF_LOCAL },
    ],
  },
};

export const esSiteFaqs: Faq[] = [
  {
    question: '¿Qué es Filemite?',
    answer:
      'Filemite es un sitio web gratuito con herramientas pequeñas y enfocadas para imágenes y PDF: comprimir, convertir, redimensionar, recortar, censurar y anotar imágenes, y unir, dividir, firmar, censurar y comprimir PDF. No hay registro ni marca de agua.',
  },
  {
    question: '¿Filemite es realmente gratis?',
    answer: 'Sí. Todas las herramientas se pueden usar gratis y sin cuenta, y Filemite no añade marcas de agua a tus archivos.',
  },
  {
    question: '¿Se suben o se guardan mis archivos?',
    answer:
      'Las herramientas de PDF y la mayoría de las de imagen se ejecutan por completo en tu navegador, así que esos archivos nunca salen de tu dispositivo. Las herramientas de comprimir, convertir, redimensionar, eliminar metadatos y favicon procesan las imágenes en memoria en el servidor y las descartan de inmediato. No se guarda nada.',
  },
  {
    question: '¿Es seguro usar Filemite con documentos sensibles?',
    answer:
      'Las herramientas de PDF, incluidas firmar y censurar, se ejecutan en tu dispositivo, así que los contratos, los documentos de identidad y los documentos financieros nunca se suben.',
  },
  {
    question: '¿Hay un límite de tamaño de archivo?',
    answer: `Los PDF pueden pesar hasta 250 MB cada uno. Las herramientas de imagen que se ejecutan en el servidor admiten ${MAX_IMAGE_BATCH} imágenes por lote y ${formatBytes(MAX_IMAGE_BYTES)} por imagen, y cada visitante puede procesar ${IMAGES_PER_HOUR} por hora, para mantener el servicio rápido para todos. La herramienta de comprimir gestiona las imágenes más grandes en tu navegador.`,
  },
  {
    question: '¿El código fuente está disponible?',
    answer: 'Sí. Filemite es de código abierto bajo la licencia AGPL-3.0 en GitHub.',
  },
];
