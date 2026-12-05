import type { ToolText } from '../index';

/** French registry copy per tool. Longer guide copy (steps, FAQs) falls back to English for now. */
export const frTools: Record<string, ToolText> = {
  'image-compress': {
    title: 'Compresser des images',
    shortTitle: 'Compresser',
    description: 'Réduisez le poids de vos PNG, JPEG, WebP et HEIC sans perte de qualité visible.',
    seoTitle: 'Compresser des images en ligne : PNG, JPEG, WebP, HEIC',
    seoDescription:
      "Compressez jusqu'à 10 images à la fois. Préréglages intelligents pour PNG, JPEG et WebP, HEIC accepté en entrée. Traitement en mémoire, rien n'est stocké.",
    emptyTitle: 'Déposez des images à compresser',
    emptyDescription: "Ajoutez jusqu'à 20 images. Chacune est compressée dès son arrivée.",
  },
  'image-resize': {
    title: 'Redimensionner une image',
    shortTitle: 'Redimensionner',
    description: 'Définissez des dimensions exactes ou choisissez un préréglage pour les réseaux et le web.',
    seoTitle: 'Redimensionner une image en ligne : pixels exacts ou préréglages',
    seoDescription:
      'Redimensionnez des images en pixels exacts ou selon des formats de réseaux sociaux, avec les modes remplir, contenir, ajuster et étirer.',
    emptyTitle: 'Choisissez une image à redimensionner',
    emptyDescription: 'Indiquez ensuite la taille voulue ou choisissez un préréglage.',
  },
  'image-crop': {
    title: 'Recadrage intelligent',
    shortTitle: 'Recadrer',
    description: "Recadrages tenant compte du contenu pour les formats carré, story et aperçu de lien.",
    seoTitle: "Recadrage intelligent : recadrez vos images selon leur contenu",
    seoDescription:
      "Repérez le sujet d'une photo et recadrez-la automatiquement pour Instagram carré, les stories et les aperçus de lien. Fonctionne dans votre navigateur.",
    emptyTitle: 'Choisissez une photo avec un sujet bien visible',
    emptyDescription: 'Nous trouvons le point focal et le cadrons pour chaque format.',
  },
  'image-rotate': {
    title: 'Faire pivoter et retourner une image',
    shortTitle: 'Pivoter',
    description: 'Redressez une photo ou retournez-la en miroir, puis enregistrez-la en pleine résolution.',
    seoTitle: 'Faire pivoter et retourner une image en ligne : gratuit, dans votre navigateur',
    seoDescription:
      "Faites pivoter vos photos vers la gauche ou la droite et retournez-les horizontalement ou verticalement. Enregistrées en pleine résolution et jamais envoyées : tout se passe dans votre navigateur.",
    emptyTitle: 'Choisissez une image à faire pivoter',
    emptyDescription: 'Faites-la pivoter, retournez-la, puis enregistrez-la en taille réelle.',
  },
  'image-redact': {
    title: 'Flouter et censurer une image',
    shortTitle: 'Censurer',
    description: 'Masquez visages, noms et numéros avec un rectangle noir, de la pixellisation ou du flou.',
    seoTitle: 'Flouter et censurer des parties d’une image : privé, dans votre navigateur',
    seoDescription:
      "Dessinez des cadres sur des visages, plaques d'immatriculation, noms ou numéros et masquez-les avec un bloc plein, de la pixellisation ou du flou. L'image ne quitte jamais votre appareil.",
    emptyTitle: 'Choisissez une image à censurer',
    emptyDescription: 'Dessinez ensuite des cadres sur tout ce que vous voulez masquer.',
  },
  'image-watermark': {
    title: 'Ajouter un filigrane',
    shortTitle: 'Filigrane',
    description: 'Apposez du texte ou votre logo sur une photo, une seule fois ou en mosaïque.',
    seoTitle: 'Ajouter un filigrane à vos photos : texte ou logo, dans votre navigateur',
    seoDescription:
      'Ajoutez un filigrane de texte ou de logo à vos images. Choisissez taille, opacité, position et angle, ou répétez-le sur toute l’image. Fonctionne entièrement dans votre navigateur.',
    emptyTitle: 'Choisissez une image à filigraner',
    emptyDescription: "Ajoutez du texte ou un logo, puis placez-le où vous voulez.",
  },
  'image-scrub': {
    title: 'Supprimer les métadonnées',
    shortTitle: 'Nettoyer',
    description: 'Supprimez EXIF, localisation GPS et données de l’appareil avant de partager.',
    seoTitle: 'Supprimer les métadonnées EXIF et GPS des photos',
    seoDescription:
      "Supprimez EXIF, localisation GPS et détails de l'appareil de vos photos avant de les partager. Une copie propre en quelques secondes.",
    emptyTitle: 'Choisissez une photo à nettoyer',
    emptyDescription: 'Une copie sûre à partager est prête dès l’envoi.',
  },
  'image-palette': {
    title: 'Palette de couleurs',
    shortTitle: 'Palette',
    description: "Extrayez les couleurs dominantes d'une image sous forme de codes HEX.",
    seoTitle: "Extraire une palette de couleurs d'une image",
    seoDescription:
      'Trouvez les couleurs dominantes de n’importe quelle image et copiez-les en HEX, RGB ou HSL, ou sous forme de variables CSS. Fonctionne dans votre navigateur.',
    emptyTitle: 'Choisissez une image',
    emptyDescription: 'Ses couleurs dominantes apparaissent aussitôt : cliquez sur l’une d’elles pour la copier.',
  },
  'image-favicon': {
    title: 'Générateur de favicon',
    shortTitle: 'Favicon',
    description: "Toutes les tailles de favicon, une icône Apple Touch et favicon.ico à partir d'une seule image.",
    seoTitle: 'Générateur de favicon : PNG, ICO et icône Apple Touch',
    seoDescription:
      "Générez des favicons PNG de 16 à 256 px, un favicon.ico multi-tailles et une icône Apple Touch à partir d'une seule image.",
    emptyTitle: 'Choisissez un logo ou une icône carrée',
    emptyDescription: 'Un PNG avec transparence donne les meilleurs résultats. Nous créons tout le jeu.',
  },
  'image-convert': {
    title: "Convertir le format d'image",
    shortTitle: 'Convertir',
    description: 'Transformez HEIC, PNG, JPEG et WebP en JPG, PNG ou WebP, en un seul lot.',
    seoTitle: 'Convertir des images : HEIC en JPG, PNG en WebP et plus',
    seoDescription:
      "Convertissez HEIC en JPG, PNG en WebP, WebP en PNG et plus encore. Jusqu'à 10 images à la fois en pleine qualité, traitées en mémoire et jamais stockées.",
    emptyTitle: 'Déposez des images à convertir',
    emptyDescription: "HEIC d'un iPhone, PNG, JPEG ou WebP. Vous choisirez le format ensuite.",
  },
  'image-collage': {
    title: 'Créateur de collages',
    shortTitle: 'Collage',
    description: 'Disposez vos photos en grille avec espacement, coins arrondis et arrière-plan.',
    seoTitle: 'Créateur de collages photo : grilles, espacement et arrière-plans',
    seoDescription:
      "Combinez des photos en une seule image avec des grilles, de l'espacement, des coins arrondis et une couleur de fond. Fonctionne dans votre navigateur : rien n'est envoyé.",
    emptyTitle: 'Choisissez les photos de votre collage',
    emptyDescription: 'Ajoutez de 2 à 12 photos, puis choisissez une disposition.',
  },
  'image-gif': {
    title: 'Créateur de GIF',
    shortTitle: 'GIF',
    description: 'Transformez des images en GIF animé avec le rythme de votre choix.',
    seoTitle: 'Créateur de GIF : créez un GIF animé à partir d’images',
    seoDescription:
      "Créez un GIF animé à partir de plusieurs images. Réordonnez les images, réglez vitesse et taille, et mettez-le en boucle. Fonctionne dans votre navigateur : rien n'est envoyé.",
    emptyTitle: 'Choisissez les images de votre GIF',
    emptyDescription: "Ajoutez de 2 à 40 images dans l'ordre où elles doivent défiler.",
  },
  'image-passport': {
    title: "Photo d'identité",
    shortTitle: 'Identité',
    description: "Recadrez aux formats officiels de passeport et de pièce d'identité et préparez une planche prête à imprimer.",
    seoTitle: "Photo d'identité : recadrage aux bonnes dimensions et planche d'impression",
    seoDescription:
      "Recadrez une photo aux formats de passeport et de pièce d'identité des États-Unis, de l'UE, du Royaume-Uni, de l'Inde et d'autres pays à 300 ppp, puis téléchargez une planche 4×6 ou A4 prête à imprimer. Fonctionne dans votre navigateur.",
    emptyTitle: 'Choisissez une photo de face',
    emptyDescription: 'Fond uni et clair, tête bien droite. Choisissez ensuite un pays et un format.',
  },
  'image-beautify': {
    title: "Embellisseur de captures d'écran",
    shortTitle: 'Embellir',
    description: "Encadrez vos captures avec un dégradé, des marges, des coins arrondis et une ombre douce.",
    seoTitle: "Embellisseur de captures d'écran : arrière-plans, ombres et cadres",
    seoDescription:
      "Donnez du style à vos captures d'écran : arrière-plan dégradé, marges, coins arrondis, ombre et barre de fenêtre en option. Fonctionne dans votre navigateur.",
    emptyTitle: "Choisissez une capture d'écran",
    emptyDescription: 'Nous l’encadrons avec un arrière-plan, une ombre et des coins arrondis.',
  },
  'image-annotate': {
    title: 'Annoter une image',
    shortTitle: 'Annoter',
    description: "Ajoutez flèches, cadres, texte et étapes numérotées à vos captures d'écran et photos.",
    seoTitle: "Annoter des captures d'écran : flèches, cadres, texte et étapes",
    seoDescription:
      "Annotez une capture d'écran ou une photo avec des flèches, rectangles, surlignages, texte, étapes numérotées et dessin à main levée. Fonctionne dans votre navigateur : rien n'est envoyé.",
    emptyTitle: 'Choisissez une image à annoter',
    emptyDescription: 'Ajoutez ensuite flèches, cadres, texte et étapes numérotées.',
  },
  'pdf-merge': {
    title: 'Fusionner des PDF',
    shortTitle: 'Fusionner',
    description: 'Combinez des PDF en un seul fichier, dans l’ordre voulu. Les signets sont conservés.',
    seoTitle: 'Fusionner des fichiers PDF : gratuit, privé, dans votre navigateur',
    seoDescription:
      'Combinez des PDF dans l’ordre de votre choix par glisser-déposer. Les signets sont conservés et vous pouvez en ajouter un par fichier. Les fichiers ne quittent jamais votre appareil.',
    emptyTitle: 'Choisissez les PDF à fusionner',
    emptyDescription: "Ajoutez au moins deux fichiers, puis faites-les glisser dans l'ordre voulu.",
  },
  'pdf-split': {
    title: 'Diviser un PDF',
    shortTitle: 'Diviser',
    description: 'Découpez un PDF en plusieurs fichiers : toutes les N pages ou exactement où vous le décidez.',
    seoTitle: 'Diviser un PDF : toutes les N pages ou par plages personnalisées',
    seoDescription:
      'Divisez un PDF toutes les N pages, par plages personnalisées ou en cliquant entre les pages. Fonctionne entièrement dans votre navigateur.',
    emptyTitle: 'Choisissez un PDF à diviser',
    emptyDescription: 'Prévisualisez chaque page, puis découpez en autant de fichiers que nécessaire.',
  },
  'pdf-extract': {
    title: 'Extraire des pages',
    shortTitle: 'Extraire',
    description: 'Choisissez des pages à enregistrer dans un nouveau PDF, ou retirez celles dont vous ne voulez pas.',
    seoTitle: "Extraire ou supprimer des pages d'un PDF",
    seoDescription:
      'Sélectionnez les pages à conserver ou à supprimer en cliquant ou en saisissant des plages comme 1-3, 8, 10-z. Les fichiers ne quittent jamais votre appareil.',
    emptyTitle: 'Choisissez un PDF à extraire',
    emptyDescription: 'Cliquez sur les pages ou saisissez des plages comme 1-3, 8, 10-z.',
  },
  'pdf-organize': {
    title: 'Faire pivoter et réorganiser les pages',
    shortTitle: 'Organiser',
    description: 'Faites pivoter les pages et faites-les glisser dans un nouvel ordre. Rien ne quitte votre appareil.',
    seoTitle: 'Faire pivoter et réorganiser les pages d’un PDF : gratuit, dans votre navigateur',
    seoDescription:
      'Faites pivoter des pages isolées ou tout le document et faites glisser les pages dans un nouvel ordre. Liens, formulaires et signets sont conservés. Les fichiers ne quittent jamais votre appareil.',
    emptyTitle: 'Choisissez un PDF à organiser',
    emptyDescription: "Prévisualisez chaque page, puis faites-la pivoter ou glissez-la dans l'ordre voulu.",
  },
  'pdf-compress': {
    title: 'Compresser un PDF',
    shortTitle: 'Compresser',
    description: 'Allégez vos PDF tout en gardant un texte net et consultable.',
    seoTitle: 'Compresser un PDF : fichiers plus légers, texte net',
    seoDescription:
      'Réduisez vos PDF par niveau de qualité ou jusqu’à une taille cible. Le texte reste net et consultable. Fonctionne entièrement dans votre navigateur.',
    emptyTitle: 'Choisissez un PDF à compresser',
    emptyDescription: 'Les images sont ré-encodées et les polices allégées : le texte reste net et sélectionnable.',
  },
  'pdf-from-images': {
    title: 'Images en PDF',
    shortTitle: 'Depuis des images',
    description: 'Combinez photos et scans en un seul PDF : choisissez format de page, marges et ordre.',
    seoTitle: 'Images en PDF : JPG, PNG et WebP dans un seul PDF',
    seoDescription:
      "Transformez des JPG, PNG, WebP et autres images en un seul PDF. Réordonnez les pages, choisissez A4, Letter ou l'ajustement à l'image, et réglez les marges. Les fichiers ne quittent jamais votre appareil.",
    emptyTitle: 'Choisissez les images à convertir en PDF',
    emptyDescription: "Ajoutez des photos ou des scans, puis faites-les glisser dans l'ordre des pages.",
  },
  'pdf-to-images': {
    title: 'PDF en images',
    shortTitle: 'En images',
    description: 'Enregistrez les pages d’un PDF en images PNG ou JPG nettes, toutes ou seulement celles que vous choisissez.',
    seoTitle: 'PDF en JPG et PNG : exportez les pages en images',
    seoDescription:
      "Convertissez les pages d'un PDF en PNG ou JPG jusqu'à 300 ppp. Exportez toutes les pages ou une plage, dans un ZIP. Fonctionne entièrement dans votre navigateur.",
    emptyTitle: 'Choisissez un PDF à exporter',
    emptyDescription: 'Chaque page devient une image que vous pouvez télécharger.',
  },
  'pdf-sign': {
    title: 'Signer un PDF',
    shortTitle: 'Signer',
    description: 'Dessinez, saisissez ou importez votre signature et placez-la où vous voulez sur la page.',
    seoTitle: 'Signer un PDF en ligne : dessinez, saisissez ou importez votre signature',
    seoDescription:
      'Signez un PDF en dessinant, saisissant ou important votre signature, puis faites-la glisser en place et redimensionnez-la. Votre document ne quitte jamais votre appareil.',
    emptyTitle: 'Choisissez un PDF à signer',
    emptyDescription: 'Créez votre signature, puis déposez-la sur la page.',
  },
  'pdf-annotate': {
    title: 'Remplir et annoter un PDF',
    shortTitle: 'Annoter',
    description: 'Saisissez dans des formulaires, cochez des cases, surlignez et dessinez des formes sur n’importe quel PDF.',
    seoTitle: 'Remplir et annoter un PDF : texte, coches, surlignages',
    seoDescription:
      "Ajoutez du texte, des coches, des surlignages, des rectangles, des ellipses, des flèches et des lignes à un PDF. Remplissez un formulaire sans champs. Fonctionne entièrement dans votre navigateur.",
    emptyTitle: 'Choisissez un PDF à remplir ou annoter',
    emptyDescription: 'Cliquez pour ajouter du texte et des coches, faites glisser pour surligner ou dessiner.',
  },
  'pdf-redact': {
    title: 'Censurer un PDF',
    shortTitle: 'Censurer',
    description: 'Supprimez définitivement le texte et les images sous des rectangles noirs, pas seulement les recouvrir.',
    seoTitle: 'Censurer un PDF : supprimer définitivement les textes sensibles',
    seoDescription:
      "Dessinez des cadres sur des noms, des numéros et des images dans un PDF et supprimez définitivement ce qu'il y a dessous. Le texte est effacé du fichier, pas seulement masqué. Fonctionne dans votre navigateur.",
    emptyTitle: 'Choisissez un PDF à censurer',
    emptyDescription: 'Dessinez des cadres sur ce qu’il faut masquer. C’est supprimé du fichier pour de bon.',
  },
  'creator-carousel': {
    title: 'Créateur de carrousels continus',
    shortTitle: 'Carrousel',
    description: "Alignez des photos côte à côte, ou découpez un panorama, en diapositives Instagram qui s'enchaînent.",
    seoTitle: 'Créateur de carrousels Instagram continus : gratuit, dans votre navigateur',
    seoDescription:
      "Créez un carrousel Instagram continu : découpez un panorama ou répartissez des photos sur plusieurs diapositives pour qu'elles s'alignent au balayage. Exporte des diapositives de 1080 px dans l'ordre. Rien n'est envoyé.",
    emptyTitle: 'Déposez les photos de votre carrousel',
    emptyDescription: "Plusieurs photos se placent côte à côte sur les diapositives ; une photo large devient un panorama.",
  },
};
