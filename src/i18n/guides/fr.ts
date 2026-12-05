import { formatBytes } from '@/lib/format';
import { IMAGES_PER_HOUR, MAX_IMAGE_BATCH, MAX_IMAGE_BYTES } from '@/lib/limits';
import type { Faq, ToolContent } from '@/lib/tool-content';
import type { ToolId } from '@/lib/tools';

const NO_UPLOAD = 'Non. Tout s’exécute dans votre navigateur : le fichier ne quitte jamais votre appareil.';
const PDF_LOCAL = 'Non. Cela s’exécute dans votre navigateur et le PDF ne quitte jamais votre appareil.';
const IN_MEMORY = `Les images sont traitées en mémoire sur le serveur et supprimées dès que vous avez le résultat. Elles ne sont jamais écrites sur disque ni conservées. Vous pouvez traiter jusqu’à ${MAX_IMAGE_BATCH} images par lot, de ${formatBytes(MAX_IMAGE_BYTES)} chacune, et ${IMAGES_PER_HOUR} par heure.`;

export const frGuides: Record<ToolId, ToolContent> = {
  'image-compress': {
    summary: `Filemite compresse gratuitement les images PNG, JPEG, WebP et HEIC, sans inscription et sans filigrane. Choisissez Meilleure, Équilibrée ou Plus petite, déposez jusqu’à ${MAX_IMAGE_BATCH} images et téléchargez des fichiers plus légers qui ont le même aspect. Les images sont traitées en mémoire et jamais stockées.`,
    steps: [
      'Déposez vos images sur la page ou choisissez-les depuis votre appareil.',
      'Choisissez Meilleure, Équilibrée ou Plus petite, changez le format de sortie si vous le souhaitez et comparez la taille avant et après.',
      'Téléchargez chaque image compressée, ou toutes ensemble.',
    ],
    faqs: [
      {
        question: 'Comment réduire la taille d’une image sans perdre en qualité ?',
        answer:
          'Commencez avec le niveau Équilibrée et conservez le format d’origine, ou passez à WebP pour des fichiers plus petits. Filemite affiche la taille d’origine et la taille compressée pour que vous choisissiez le fichier le plus petit qui reste beau.',
      },
      {
        question: 'Filemite stocke-t-il mes images ?',
        answer: `Les images jusqu’à ${formatBytes(MAX_IMAGE_BYTES)} sont traitées en mémoire sur le serveur et supprimées dès que vous avez le résultat. Elles ne sont jamais écrites sur disque ni conservées. Les images plus volumineuses sont compressées dans votre navigateur et ne sont jamais envoyées, mais le résultat peut être un peu plus gros. Vous pouvez ajouter jusqu’à ${MAX_IMAGE_BATCH} images par lot.`,
      },
      {
        question: 'Puis-je compresser des photos HEIC de mon iPhone ?',
        answer:
          'Oui. Les fichiers HEIC et HEIF sont acceptés en entrée. Avec le format d’origine conservé, ils ressortent en JPEG, ou vous pouvez choisir WebP, JPEG ou PNG.',
      },
    ],
  },
  'image-resize': {
    summary:
      'Filemite redimensionne gratuitement les images à des dimensions exactes en pixels ou selon des préréglages prêts pour les réseaux sociaux. Choisissez Remplir, Contenir, Ajuster ou Étirer, puis téléchargez le résultat. Les images sont traitées en mémoire et jamais stockées.',
    steps: [
      'Ajoutez l’image à redimensionner.',
      'Saisissez une largeur et une hauteur, ou choisissez un préréglage comme Carré, Story, Full HD, Aperçu de lien, Miniature ou Moitié.',
      'Choisissez comment l’image doit s’adapter, puis téléchargez le fichier redimensionné.',
    ],
    faqs: [
      {
        question: 'Comment redimensionner une image à une taille exacte en pixels ?',
        answer:
          'Saisissez la largeur et la hauteur voulues et choisissez un mode d’ajustement. Remplir comble le cadre et rogne les bords, Contenir affiche toute l’image dans le cadre avec un remplissage transparent, Étirer occupe exactement la taille en ignorant la forme d’origine, et Ajuster réduit l’image pour qu’elle tienne dans la taille sans remplissage.',
      },
      { question: 'Le redimensionnement envoie-t-il mon image ?', answer: IN_MEMORY },
    ],
  },
  'image-crop': {
    summary:
      'Filemite repère le sujet d’une photo et la recadre en une seule fois pour les publications carrées, portrait, les stories, les aperçus de lien et le format large. Il s’exécute dans votre navigateur : la photo n’est donc jamais envoyée.',
    steps: [
      'Ajoutez une photo.',
      'Cochez les formats voulus : carré, portrait, story ou reel, aperçu de lien ou format large.',
      'Téléchargez les recadrages un par un, ou tous dans un ZIP.',
    ],
    faqs: [
      {
        question: 'Comment le recadrage intelligent décide-t-il quoi garder ?',
        answer:
          'Il détecte le sujet à partir des teintes de peau, des contours et de la saturation, puis centre chaque recadrage dessus. Les recadrages ne sont jamais agrandis au-delà de la résolution de la photo d’origine.',
      },
      { question: 'Ma photo est-elle envoyée quand je la recadre ?', answer: NO_UPLOAD },
    ],
  },
  'image-rotate': {
    summary:
      'Filemite fait pivoter les photos vers la gauche ou la droite et les retourne horizontalement ou verticalement, puis les enregistre en pleine résolution. Il s’exécute dans votre navigateur : la photo n’est donc jamais envoyée.',
    steps: [
      'Ajoutez une photo.',
      'Faites-la pivoter vers la gauche ou la droite, ou retournez-la horizontalement ou verticalement.',
      'Téléchargez l’image corrigée.',
    ],
    faqs: [
      {
        question: 'Comment corriger une photo de travers ou à l’envers ?',
        answer:
          'Ajoutez la photo, faites-la pivoter par pas de 90 degrés jusqu’à ce qu’elle soit droite, puis enregistrez-la. Le fichier enregistré est réellement pivoté, il s’affiche donc correctement dans toutes les applications.',
      },
      {
        question: 'Faire pivoter réduit-il la qualité de ma photo ?',
        answer: `Elle est enregistrée en pleine résolution dans le format d’origine (GIF et AVIF deviennent PNG). ${NO_UPLOAD}`,
      },
    ],
  },
  'image-redact': {
    summary:
      'Filemite masque les visages, plaques d’immatriculation, noms et numéros d’une image avec un bloc plein, de la pixellisation ou du flou. Dessinez un cadre sur chaque zone et téléchargez le résultat. Il s’exécute dans votre navigateur : l’image ne quitte donc jamais votre appareil.',
    steps: [
      'Ajoutez l’image.',
      'Dessinez un cadre sur chaque visage, nom ou numéro à masquer.',
      'Choisissez un bloc plein, de la pixellisation ou du flou, puis téléchargez l’image.',
    ],
    faqs: [
      {
        question: 'Comment flouter un visage ou du texte dans une capture d’écran ?',
        answer:
          'Ajoutez la capture, dessinez un cadre sur la zone, choisissez le flou et enregistrez. Pour du texte sensible, un bloc noir plein ou une forte pixellisation est plus sûr qu’un flou léger.',
      },
      { question: 'Mon image est-elle envoyée pour en masquer des parties ?', answer: NO_UPLOAD },
    ],
  },
  'image-watermark': {
    summary:
      'Filemite ajoute un filigrane de texte ou de logo à vos photos, une seule fois ou en mosaïque sur toute l’image. Vous réglez la taille, l’opacité, la position et l’angle. Il s’exécute dans votre navigateur : rien n’est donc envoyé.',
    steps: [
      'Ajoutez une photo.',
      'Saisissez votre texte ou importez un logo.',
      'Réglez la taille, l’opacité, la position et l’angle, puis téléchargez l’image filigranée.',
    ],
    faqs: [
      {
        question: 'Comment ajouter gratuitement un filigrane à une photo ?',
        answer:
          'Ajoutez la photo, saisissez du texte ou importez un logo, ajustez l’opacité et la position, puis enregistrez. Filemite n’ajoute pas son propre filigrane.',
      },
      {
        question: 'Puis-je répéter un filigrane sur toute l’image ?',
        answer: 'Oui. Passez à une disposition en mosaïque pour répéter le filigrane sur l’image et réglez l’angle souhaité.',
      },
    ],
  },
  'image-scrub': {
    summary:
      'Filemite supprime les données EXIF, la localisation GPS et les détails de l’appareil de vos photos, pour que vous puissiez les partager sans révéler où elles ont été prises. Les images sont traitées en mémoire et jamais stockées.',
    steps: [
      'Ajoutez les photos à nettoyer.',
      'Lancez la suppression des métadonnées.',
      'Téléchargez les copies propres. Vos originaux ne sont pas modifiés.',
    ],
    faqs: [
      {
        question: 'Comment supprimer la localisation d’une photo ?',
        answer:
          'Ajoutez la photo à Filemite et téléchargez la copie nettoyée. Les coordonnées GPS, le modèle d’appareil, les horodatages et les autres champs EXIF sont retirés du nouveau fichier.',
      },
      { question: 'Filemite conserve-t-il mes photos ?', answer: IN_MEMORY },
    ],
  },
  'image-palette': {
    summary:
      'Filemite trouve les couleurs dominantes de n’importe quelle image et vous permet de les copier en valeurs HEX, RGB ou HSL, ou en variables CSS. Il s’exécute dans votre navigateur : l’image n’est donc jamais envoyée.',
    steps: [
      'Ajoutez une image.',
      'Passez en revue les couleurs extraites.',
      'Choisissez HEX, RGB ou HSL et copiez une couleur ou toute la palette en variables CSS.',
    ],
    faqs: [
      {
        question: 'Comment obtenir les codes HEX des couleurs d’une image ?',
        answer: 'Ajoutez l’image et Filemite liste ses couleurs dominantes avec leurs codes HEX. Cliquez sur une couleur pour la copier.',
      },
      { question: 'Mon image est-elle envoyée pour trouver ses couleurs ?', answer: NO_UPLOAD },
    ],
  },
  'image-favicon': {
    summary:
      'Filemite transforme une image en un jeu complet de favicons : des PNG de 16 à 256 pixels, un favicon.ico multi-tailles et une icône Apple Touch. Les images sont traitées en mémoire et jamais stockées.',
    steps: [
      'Ajoutez un logo ou une icône carrée.',
      'Générez le jeu de favicons.',
      'Téléchargez les fichiers et ajoutez-les à votre site.',
    ],
    faqs: [
      {
        question: 'De quelles tailles un favicon a-t-il besoin ?',
        answer:
          'Un favicon.ico contenant des icônes de 16, 32 et 48 pixels couvre les navigateurs, et une icône Apple Touch couvre les écrans d’accueil de l’iPhone et de l’iPad. Filemite crée ces fichiers et des PNG jusqu’à 256 pixels en une seule fois.',
      },
      { question: 'Filemite conserve-t-il mon logo ?', answer: IN_MEMORY },
    ],
  },
  'image-convert': {
    summary: `Filemite convertit HEIC en JPG, PNG en WebP, WebP en PNG et plus encore, jusqu’à ${MAX_IMAGE_BATCH} images à la fois. Les images sont traitées en mémoire et jamais stockées.`,
    steps: [
      'Ajoutez vos images. HEIC, PNG, JPEG et WebP sont acceptés.',
      'Choisissez JPG, PNG ou WebP comme format de sortie.',
      'Téléchargez les images converties.',
    ],
    faqs: [
      {
        question: 'Comment convertir du HEIC en JPG ?',
        answer:
          'Ajoutez les photos HEIC, choisissez JPG comme format de sortie et téléchargez les fichiers convertis. Cela fonctionne avec les photos prises sur un iPhone.',
      },
      {
        question: 'Entre quels formats puis-je convertir ?',
        answer: 'Vous pouvez convertir HEIC, PNG, JPEG et WebP en JPG, PNG ou WebP.',
      },
      { question: 'Filemite stocke-t-il mes images ?', answer: IN_MEMORY },
    ],
  },
  'image-collage': {
    summary:
      'Filemite combine des photos en une seule image avec une disposition en grille, mise en avant, ligne ou colonne, avec l’espacement, les coins arrondis et la couleur de fond de votre choix. Il s’exécute dans votre navigateur : rien n’est donc envoyé.',
    steps: [
      'Ajoutez vos photos.',
      'Choisissez une disposition et réglez l’espacement, les coins et l’arrière-plan.',
      'Téléchargez le collage.',
    ],
    faqs: [
      {
        question: 'Comment mettre plusieurs photos dans une seule image ?',
        answer: 'Ajoutez les photos, choisissez une disposition en grille, mise en avant, ligne ou colonne, puis téléchargez l’image combinée.',
      },
      { question: 'Mes photos sont-elles envoyées pour faire un collage ?', answer: NO_UPLOAD },
    ],
  },
  'creator-carousel': {
    summary:
      'Filemite crée des carrousels Instagram continus : une image large découpée en diapositives égales qui s’alignent exactement quand on balaie. Placez plusieurs photos côte à côte, bord à bord, pour que chacune passe d’une diapositive à la suivante, découpez un panorama, ou disposez les photos librement. Il s’exécute dans votre navigateur : rien n’est donc envoyé.',
    steps: [
      'Ajoutez une photo large pour un panorama, ou plusieurs photos à disposer.',
      'Choisissez le nombre de diapositives et leur forme, puis faites glisser les cartes photo dans l’ordre voulu.',
      'Téléchargez les diapositives numérotées et publiez-les sur Instagram dans cet ordre.',
    ],
    faqs: [
      {
        question: 'Qu’est-ce qu’un carrousel continu ?',
        answer:
          'C’est une publication en carrousel dont les diapositives s’assemblent en une seule longue image. Instagram affiche les diapositives bord à bord : une photo placée à cheval sur la coupe entre deux diapositives paraît donc ininterrompue quand on balaie de l’une à l’autre.',
      },
      {
        question: 'Quelle est la taille des diapositives ?',
        answer:
          'Chaque diapositive fait 1080 pixels de large : 1080 × 1350 pour du 4:5, 1080 × 1440 pour du 3:4, ou 1080 × 1080 pour du carré. Toutes les diapositives d’une publication ont la même forme, car Instagram recadre toutes les diapositives selon la forme de la première.',
      },
      {
        question: 'Combien de diapositives puis-je créer ?',
        answer:
          'De 2 à 10. Les fichiers sont numérotés (carousel-01.jpg, carousel-02.jpg, etc.) pour que vous puissiez les ajouter à Instagram dans le bon ordre.',
      },
      { question: 'Mes photos sont-elles envoyées ?', answer: NO_UPLOAD },
    ],
  },
  'image-gif': {
    summary:
      'Filemite crée un GIF animé à partir d’un ensemble d’images. Faites glisser les images dans l’ordre, réglez la vitesse et la taille, et choisissez s’il boucle ou fait un aller-retour. Vous pouvez utiliser de 2 à 40 images. Il s’exécute dans votre navigateur : rien n’est donc envoyé.',
    steps: [
      'Ajoutez les images qui formeront vos images clés.',
      'Faites-les glisser dans l’ordre et réglez le délai, la taille (240, 480 ou 720 pixels) et la boucle.',
      'Téléchargez le GIF.',
    ],
    faqs: [
      {
        question: 'Comment faire un GIF à partir de photos ?',
        answer: 'Ajoutez les photos dans l’ordre voulu, réglez le délai entre les images et téléchargez le GIF animé.',
      },
      { question: 'Mes images sont-elles envoyées pour faire le GIF ?', answer: NO_UPLOAD },
    ],
  },
  'image-passport': {
    summary:
      'Filemite recadre une photo aux formats de passeport et de pièce d’identité des États-Unis, de l’UE, du Royaume-Uni, de l’Inde, du Canada, de l’Australie, de la Chine et du Japon, ou à une taille personnalisée, à 300 ppp, puis prépare une planche 4×6, 5×7 ou A4 prête à imprimer. Il s’exécute dans votre navigateur : votre photo n’est donc jamais envoyée.',
    steps: [
      'Ajoutez une photo de portrait.',
      'Choisissez le pays ou le format de la pièce d’identité, puis faites glisser et zoomez la photo pour centrer votre visage dans le guide.',
      'Téléchargez la photo seule ou une planche 4×6, 5×7 ou A4 prête à imprimer.',
    ],
    faqs: [
      {
        question: 'Comment faire une photo d’identité à la maison ?',
        answer:
          'Prenez une photo de face sur un fond uni, choisissez votre pays dans Filemite, ajustez le recadrage et imprimez la planche sur du papier photo. Vérifiez les règles de l’autorité émettrice concernant le fond et l’expression.',
      },
      { question: 'Ma photo est-elle envoyée ?', answer: NO_UPLOAD },
    ],
  },
  'image-beautify': {
    summary:
      'Filemite donne du style à vos captures d’écran avec un arrière-plan dégradé, des marges, des coins arrondis, une ombre et une barre de fenêtre en option. Il s’exécute dans votre navigateur : rien n’est donc envoyé.',
    steps: [
      'Ajoutez une capture d’écran.',
      'Choisissez un arrière-plan, des marges, des coins et une ombre.',
      'Téléchargez l’image encadrée.',
    ],
    faqs: [
      {
        question: 'Comment ajouter un arrière-plan à une capture d’écran ?',
        answer: 'Ajoutez la capture, choisissez un dégradé, réglez les marges et le rayon des coins, puis téléchargez la nouvelle image.',
      },
      { question: 'Ma capture d’écran est-elle envoyée ?', answer: NO_UPLOAD },
    ],
  },
  'image-annotate': {
    summary:
      'Filemite annote captures d’écran et photos avec des flèches, rectangles, surlignages, texte, étapes numérotées et dessin à main levée. Il s’exécute dans votre navigateur : rien n’est donc envoyé.',
    steps: [
      'Ajoutez une capture d’écran ou une photo.',
      'Choisissez un outil et dessinez ou saisissez du texte sur l’image.',
      'Téléchargez l’image annotée.',
    ],
    faqs: [
      {
        question: 'Comment ajouter des flèches et du texte à une capture d’écran ?',
        answer: 'Ajoutez la capture, choisissez l’outil flèche ou texte, cliquez à l’endroit voulu et téléchargez le résultat.',
      },
      { question: 'Ma capture d’écran est-elle envoyée ?', answer: NO_UPLOAD },
    ],
  },
  'pdf-merge': {
    summary:
      'Filemite fusionne des PDF en un seul fichier, dans l’ordre de votre choix. Les signets sont conservés, et vous pouvez en ajouter un pour chaque fichier. Les liens et les champs de formulaire des PDF ne sont pas repris. Les fichiers sont traités sur votre appareil et jamais envoyés.',
    steps: [
      'Ajoutez les PDF à combiner.',
      'Faites-les glisser dans l’ordre voulu.',
      'Téléchargez le PDF fusionné.',
    ],
    faqs: [
      {
        question: 'Comment combiner gratuitement des fichiers PDF ?',
        answer: 'Ajoutez les PDF, faites-les glisser dans l’ordre voulu et téléchargez un seul fichier fusionné. Pas d’inscription, pas de filigrane.',
      },
      {
        question: 'La fusion conserve-t-elle les liens et les champs de formulaire ?',
        answer:
          'La fusion conserve les signets de chaque fichier, mais les liens et les champs de formulaire remplissables des PDF ne sont pas repris dans le fichier fusionné. Si vous en avez besoin, remplissez ou liez le PDF fusionné ensuite.',
      },
      {
        question: 'Mes PDF sont-ils envoyés quand je les fusionne ?',
        answer: 'Non. La fusion s’exécute dans votre navigateur : vos documents ne quittent donc jamais votre appareil.',
      },
    ],
  },
  'pdf-split': {
    summary:
      'Filemite divise un PDF toutes les N pages, selon des plages de pages personnalisées, ou là où vous cliquez entre les pages. Il s’exécute dans votre navigateur : votre document n’est donc jamais envoyé.',
    steps: [
      'Ajoutez le PDF.',
      'Choisissez comment le diviser : toutes les N pages, par plages personnalisées ou entre les pages.',
      'Téléchargez les nouveaux fichiers.',
    ],
    faqs: [
      {
        question: 'Comment diviser un PDF en fichiers séparés ?',
        answer: 'Ajoutez le PDF et choisissez une règle de division, comme toutes les 5 pages ou des plages comme 1-3, 4-8. Téléchargez ensuite les résultats.',
      },
      { question: 'Mon PDF est-il envoyé ?', answer: 'Non. La division s’exécute dans votre navigateur et le PDF ne quitte jamais votre appareil.' },
    ],
  },
  'pdf-extract': {
    summary:
      'Filemite enregistre des pages choisies d’un PDF dans un nouveau fichier, ou retire les pages dont vous ne voulez pas. Sélectionnez les pages en cliquant ou en saisissant des plages. Il s’exécute dans votre navigateur : votre document n’est donc jamais envoyé.',
    steps: [
      'Ajoutez le PDF.',
      'Cliquez sur les pages à conserver ou à supprimer, ou saisissez des plages comme 1-3, 8, 10-z.',
      'Téléchargez le nouveau PDF.',
    ],
    faqs: [
      {
        question: 'Comment supprimer des pages d’un PDF ?',
        answer: 'Ajoutez le PDF, sélectionnez les pages à retirer et téléchargez le résultat. Le fichier d’origine n’est pas modifié.',
      },
      { question: 'Mon PDF est-il envoyé ?', answer: PDF_LOCAL },
    ],
  },
  'pdf-organize': {
    summary:
      'Filemite fait pivoter des pages isolées d’un PDF ou tout le document et vous laisse faire glisser les pages dans un nouvel ordre. Les liens et les champs de formulaire sont conservés. Il s’exécute dans votre navigateur : votre document n’est donc jamais envoyé.',
    steps: [
      'Ajoutez le PDF.',
      'Faites pivoter les pages et faites-les glisser dans l’ordre voulu.',
      'Téléchargez le PDF réorganisé.',
    ],
    faqs: [
      {
        question: 'Comment faire pivoter une seule page d’un PDF ?',
        answer: 'Ajoutez le PDF, faites pivoter uniquement cette page et enregistrez. Vous pouvez aussi faire pivoter toutes les pages d’un coup.',
      },
      { question: 'Mon PDF est-il envoyé ?', answer: PDF_LOCAL },
    ],
  },
  'pdf-compress': {
    summary:
      'Filemite réduit la taille des PDF par niveau de compression ou jusqu’à une taille cible, en gardant le texte net et consultable. Il s’exécute dans votre navigateur : votre document n’est donc jamais envoyé.',
    steps: [
      'Ajoutez le PDF.',
      'Choisissez Légère, Équilibrée ou Forte, ou saisissez une taille cible.',
      'Téléchargez le PDF allégé et vérifiez la taille économisée.',
    ],
    faqs: [
      {
        question: 'Comment réduire la taille d’un PDF ?',
        answer:
          'Ajoutez le PDF et choisissez Légère, Équilibrée ou Forte, ou saisissez une taille cible. Filemite recompresse les images qu’il contient et garde le texte et les graphiques vectoriels nets et consultables.',
      },
      {
        question: 'Est-il sûr de compresser ici un PDF confidentiel ?',
        answer: 'Oui. La compression s’exécute dans votre navigateur : contrats, pièces d’identité et autres PDF sensibles ne sont donc jamais envoyés.',
      },
    ],
  },
  'pdf-from-images': {
    summary:
      'Filemite transforme des JPG, PNG, WebP et autres images en un seul PDF. Réordonnez les pages, choisissez A4, Letter ou l’ajustement à l’image, et réglez les marges. Vous pouvez ajouter jusqu’à 50 images. Il s’exécute dans votre navigateur : vos fichiers ne sont donc jamais envoyés.',
    steps: [
      'Ajoutez vos images ou scans.',
      'Réordonnez-les et choisissez le format de page et les marges.',
      'Téléchargez le PDF.',
    ],
    faqs: [
      {
        question: 'Comment convertir du JPG en PDF ?',
        answer: 'Ajoutez les fichiers JPG, mettez-les dans l’ordre, choisissez un format de page et téléchargez un seul PDF.',
      },
      { question: 'Mes images sont-elles envoyées ?', answer: NO_UPLOAD },
    ],
  },
  'pdf-to-images': {
    summary:
      'Filemite enregistre les pages d’un PDF en images PNG ou JPG jusqu’à 300 ppp. Exportez toutes les pages ou une plage ; plusieurs pages arrivent dans un ZIP. Il s’exécute dans votre navigateur : votre document n’est donc jamais envoyé.',
    steps: [
      'Ajoutez le PDF.',
      'Choisissez PNG ou JPG, la résolution (72, 150 ou 300 ppp) et les pages à exporter.',
      'Téléchargez l’image, ou un ZIP si vous exportez plusieurs pages.',
    ],
    faqs: [
      {
        question: 'Comment convertir un PDF en JPG ?',
        answer: 'Ajoutez le PDF, choisissez JPG, sélectionnez les pages et la résolution, puis téléchargez les images. Plusieurs pages arrivent dans un ZIP.',
      },
      { question: 'Mon PDF est-il envoyé ?', answer: PDF_LOCAL },
    ],
  },
  'pdf-sign': {
    summary:
      'Filemite signe un PDF avec une signature que vous dessinez, saisissez ou importez, puis faites glisser en place et redimensionnez. Votre document n’est jamais envoyé.',
    steps: [
      'Ajoutez le PDF.',
      'Dessinez, saisissez ou importez votre signature.',
      'Faites-la glisser sur la page, redimensionnez-la et téléchargez le PDF signé.',
    ],
    faqs: [
      {
        question: 'Comment signer un PDF sans l’imprimer ?',
        answer:
          'Ajoutez le PDF, créez votre signature en la dessinant, en la saisissant ou en important une image, placez-la sur la page et téléchargez le fichier signé.',
      },
      {
        question: 'Est-il sûr de signer un contrat ici ?',
        answer:
          'Votre document est traité dans votre navigateur et jamais envoyé. Notez que cela ajoute une signature visuelle et qu’il ne s’agit pas d’une signature numérique à certificat.',
      },
    ],
  },
  'pdf-annotate': {
    summary:
      'Filemite ajoute du texte, des coches, des surlignages, des rectangles, des ellipses, des flèches et des lignes à un PDF, pour que vous puissiez remplir un formulaire même s’il n’a pas de champs. Il s’exécute dans votre navigateur : votre document n’est donc jamais envoyé.',
    steps: [
      'Ajoutez le PDF.',
      'Choisissez un outil et cliquez sur la page pour saisir du texte ou dessiner.',
      'Téléchargez le PDF annoté.',
    ],
    faqs: [
      {
        question: 'Comment remplir un formulaire PDF sans champs remplissables ?',
        answer:
          'Ajoutez le PDF, utilisez l’outil texte pour écrire sur la page à l’endroit de chaque réponse, cochez les cases avec l’outil coche, puis enregistrez.',
      },
      { question: 'Mon PDF est-il envoyé ?', answer: PDF_LOCAL },
    ],
  },
  'pdf-redact': {
    summary:
      'Filemite supprime définitivement le texte et les images sous les rectangles noirs que vous dessinez sur un PDF. Le contenu est effacé du fichier, pas seulement recouvert. Il s’exécute dans votre navigateur : votre document n’est donc jamais envoyé.',
    steps: [
      'Ajoutez le PDF.',
      'Dessinez des cadres sur les noms, numéros ou images à supprimer.',
      'Téléchargez le PDF caviardé, où le contenu recouvert a disparu pour de bon.',
    ],
    faqs: [
      {
        question: 'Comment caviarder correctement un PDF ?',
        answer:
          'Utilisez un outil qui supprime le contenu sous le rectangle au lieu de dessiner une forme par-dessus. Filemite retire du fichier le texte et les images sous-jacents : ils ne peuvent donc être ni copiés ni récupérés.',
      },
      {
        question: 'Pourquoi un rectangle noir ne suffit-il pas à masquer du texte dans un PDF ?',
        answer:
          'Une forme dessinée par-dessus laisse le texte d’origine dans le fichier, où il peut encore être sélectionné, copié ou extrait. Le vrai caviardage le supprime.',
      },
      { question: 'Mon PDF est-il envoyé ?', answer: PDF_LOCAL },
    ],
  },
};

export const frSiteFaqs: Faq[] = [
  {
    question: 'Qu’est-ce que Filemite ?',
    answer:
      'Filemite est un site gratuit proposant de petits outils ciblés pour les images et les PDF : compresser, convertir, redimensionner, recadrer, caviarder et annoter des images, et fusionner, diviser, signer, caviarder et compresser des PDF. Pas d’inscription, pas de filigrane.',
  },
  {
    question: 'Filemite est-il vraiment gratuit ?',
    answer: 'Oui. Chaque outil est gratuit et ne demande aucun compte, et Filemite n’ajoute pas de filigrane à vos fichiers.',
  },
  {
    question: 'Mes fichiers sont-ils envoyés ou stockés ?',
    answer:
      'Les outils PDF et la plupart des outils d’image s’exécutent entièrement dans votre navigateur : ces fichiers ne quittent donc jamais votre appareil. Les outils de compression, conversion, redimensionnement, suppression de métadonnées et favicon traitent les images en mémoire sur le serveur et les suppriment immédiatement. Rien n’est stocké.',
  },
  {
    question: 'Filemite est-il sûr pour des documents sensibles ?',
    answer:
      'Les outils PDF, y compris signer et caviarder, s’exécutent sur votre appareil : contrats, pièces d’identité et documents financiers ne sont donc jamais envoyés.',
  },
  {
    question: 'Y a-t-il une limite de taille de fichier ?',
    answer: `Les PDF peuvent faire jusqu’à 250 Mo chacun. Les outils d’image qui s’exécutent sur le serveur acceptent ${MAX_IMAGE_BATCH} images par lot et ${formatBytes(MAX_IMAGE_BYTES)} par image, et chaque visiteur peut en traiter ${IMAGES_PER_HOUR} par heure, pour garder le service rapide pour tous. L’outil de compression gère les images plus volumineuses dans votre navigateur.`,
  },
  {
    question: 'Le code source est-il disponible ?',
    answer: 'Oui. Filemite est open source sous licence AGPL-3.0 sur GitHub.',
  },
];
