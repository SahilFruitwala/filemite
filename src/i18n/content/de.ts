import type { ToolText } from '../index';

/** German registry copy per tool. Longer guide copy (steps, FAQs) falls back to English for now. */
export const deTools: Record<string, ToolText> = {
  'image-compress': {
    title: 'Bilder komprimieren',
    shortTitle: 'Komprimieren',
    description: 'PNG-, JPEG-, WebP- und HEIC-Dateien verkleinern, ohne sichtbaren Qualitätsverlust.',
    seoTitle: 'Bilder online komprimieren: PNG, JPEG, WebP, HEIC',
    seoDescription:
      'Komprimiere bis zu 10 Bilder auf einmal. Intelligente Voreinstellungen für PNG, JPEG und WebP, HEIC als Eingabe möglich. Verarbeitung im Arbeitsspeicher, nichts wird gespeichert.',
    emptyTitle: 'Bilder zum Komprimieren hierher ziehen',
    emptyDescription: 'Füge bis zu 20 Bilder hinzu. Jedes wird sofort komprimiert.',
  },
  'image-resize': {
    title: 'Bildgröße ändern',
    shortTitle: 'Skalieren',
    description: 'Exakte Maße festlegen oder eine Vorgabe für Social Media und Web wählen.',
    seoTitle: 'Bildgröße online ändern: exakte Pixel oder Vorgaben',
    seoDescription:
      'Skaliere Bilder auf exakte Pixelmaße oder Social-Media-Vorgaben, mit den Modi Füllen, Einpassen, Anpassen und Strecken.',
    emptyTitle: 'Bild zum Skalieren auswählen',
    emptyDescription: 'Dann die gewünschte Größe eingeben oder eine Vorgabe wählen.',
  },
  'image-crop': {
    title: 'Intelligenter Zuschnitt',
    shortTitle: 'Zuschneiden',
    description: 'Inhaltsbewusste Zuschnitte für Quadrat-, Story- und Link-Vorschau-Formate.',
    seoTitle: 'Intelligenter Zuschnitt: Bilder inhaltsbewusst beschneiden',
    seoDescription:
      'Erkenne das Motiv eines Fotos und schneide es automatisch für Instagram-Quadrat, Stories und Link-Vorschauen zu. Läuft in deinem Browser.',
    emptyTitle: 'Foto mit klarem Motiv auswählen',
    emptyDescription: 'Wir finden den Schwerpunkt und rahmen ihn für jedes Format passend ein.',
  },
  'image-rotate': {
    title: 'Bild drehen und spiegeln',
    shortTitle: 'Drehen',
    description: 'Ein Foto aufrichten oder spiegeln und in voller Auflösung speichern.',
    seoTitle: 'Bild online drehen und spiegeln: kostenlos, im Browser',
    seoDescription:
      'Drehe Fotos nach links oder rechts und spiegle sie horizontal oder vertikal. Gespeichert in voller Auflösung und nie hochgeladen: alles läuft in deinem Browser.',
    emptyTitle: 'Bild zum Drehen auswählen',
    emptyDescription: 'Drehen, spiegeln und in voller Größe speichern.',
  },
  'image-redact': {
    title: 'Bild unkenntlich machen',
    shortTitle: 'Schwärzen',
    description: 'Gesichter, Namen und Nummern mit schwarzem Balken, Verpixelung oder Unschärfe verbergen.',
    seoTitle: 'Teile eines Bildes verwischen und schwärzen: privat, im Browser',
    seoDescription:
      'Zeichne Rahmen über Gesichter, Kennzeichen, Namen oder Nummern und verdecke sie mit einem Block, Verpixelung oder Unschärfe. Das Bild verlässt nie dein Gerät.',
    emptyTitle: 'Bild zum Schwärzen auswählen',
    emptyDescription: 'Dann Rahmen über alles zeichnen, was verborgen werden soll.',
  },
  'image-watermark': {
    title: 'Wasserzeichen hinzufügen',
    shortTitle: 'Wasserzeichen',
    description: 'Text oder Logo auf ein Foto setzen, einmalig oder gekachelt über das ganze Bild.',
    seoTitle: 'Fotos mit Wasserzeichen versehen: Text oder Logo, im Browser',
    seoDescription:
      'Füge deinen Bildern ein Text- oder Logo-Wasserzeichen hinzu. Wähle Größe, Deckkraft, Position und Winkel oder kachele es über das ganze Bild. Läuft komplett in deinem Browser.',
    emptyTitle: 'Bild für das Wasserzeichen auswählen',
    emptyDescription: 'Text oder Logo hinzufügen und genau dort platzieren, wo du es willst.',
  },
  'image-scrub': {
    title: 'Metadaten entfernen',
    shortTitle: 'Bereinigen',
    description: 'EXIF, GPS-Standort und Kameradaten entfernen, bevor du teilst.',
    seoTitle: 'EXIF- und GPS-Metadaten aus Fotos entfernen',
    seoDescription:
      'Entferne EXIF, GPS-Standort und Kameradetails aus Fotos, bevor du sie teilst. Eine saubere Kopie in Sekunden.',
    emptyTitle: 'Foto zum Bereinigen auswählen',
    emptyDescription: 'Eine zum Teilen geeignete Kopie ist sofort nach dem Hochladen fertig.',
  },
  'image-palette': {
    title: 'Farbpalette',
    shortTitle: 'Palette',
    description: 'Die dominanten Farben eines Bildes als HEX-Codes auslesen.',
    seoTitle: 'Farbpalette aus einem Bild extrahieren',
    seoDescription:
      'Finde die dominanten Farben eines Bildes und kopiere sie als HEX, RGB oder HSL oder als CSS-Variablen. Läuft in deinem Browser.',
    emptyTitle: 'Bild auswählen',
    emptyDescription: 'Die dominanten Farben erscheinen sofort. Klicke auf eine, um sie zu kopieren.',
  },
  'image-favicon': {
    title: 'Favicon-Generator',
    shortTitle: 'Favicon',
    description: 'Alle Favicon-Größen, ein Apple Touch Icon und favicon.ico aus einem einzigen Bild.',
    seoTitle: 'Favicon-Generator: PNG, ICO und Apple Touch Icon',
    seoDescription:
      'Erzeuge Favicon-PNGs von 16 bis 256 px, eine favicon.ico mit mehreren Größen und ein Apple Touch Icon aus einem einzigen Bild.',
    emptyTitle: 'Quadratisches Logo oder Icon auswählen',
    emptyDescription: 'PNG mit Transparenz funktioniert am besten. Wir erstellen das komplette Set.',
  },
  'image-convert': {
    title: 'Bildformat konvertieren',
    shortTitle: 'Konvertieren',
    description: 'HEIC, PNG, JPEG und WebP in einem Stapel in JPG, PNG oder WebP umwandeln.',
    seoTitle: 'Bilder konvertieren: HEIC zu JPG, PNG zu WebP und mehr',
    seoDescription:
      'Konvertiere HEIC zu JPG, PNG zu WebP, WebP zu PNG und mehr. Bis zu 10 Bilder auf einmal in voller Qualität, im Arbeitsspeicher verarbeitet und nie gespeichert.',
    emptyTitle: 'Bilder zum Konvertieren hierher ziehen',
    emptyDescription: 'HEIC vom iPhone, PNG, JPEG oder WebP. Das Format wählst du danach.',
  },
  'image-collage': {
    title: 'Collage-Ersteller',
    shortTitle: 'Collage',
    description: 'Fotos im Raster anordnen, mit Abstand, runden Ecken und Hintergrund.',
    seoTitle: 'Fotocollage erstellen: Raster, Abstände und Hintergründe',
    seoDescription:
      'Kombiniere Fotos zu einem einzigen Bild mit Rasterlayouts, Abständen, runden Ecken und Hintergrundfarbe. Läuft in deinem Browser, nichts wird hochgeladen.',
    emptyTitle: 'Fotos für deine Collage auswählen',
    emptyDescription: 'Füge 2 bis 12 Fotos hinzu und wähle ein Layout.',
  },
  'image-gif': {
    title: 'GIF-Ersteller',
    shortTitle: 'GIF',
    description: 'Bilder zu einem animierten GIF mit dem Timing deiner Wahl zusammensetzen.',
    seoTitle: 'GIF-Ersteller: animiertes GIF aus Bildern erstellen',
    seoDescription:
      'Erstelle ein animiertes GIF aus mehreren Bildern. Ordne die Einzelbilder neu, stelle Tempo und Größe ein und lass es in Schleife laufen. Läuft in deinem Browser, nichts wird hochgeladen.',
    emptyTitle: 'Einzelbilder für dein GIF auswählen',
    emptyDescription: 'Füge 2 bis 40 Bilder in der Reihenfolge hinzu, in der sie abgespielt werden sollen.',
  },
  'image-passport': {
    title: 'Passfoto-Ersteller',
    shortTitle: 'Passfoto',
    description: 'Auf offizielle Pass- und Ausweisgrößen zuschneiden und einen druckfertigen Bogen anlegen.',
    seoTitle: 'Passfoto-Ersteller: auf Größe zuschneiden und Druckbogen erstellen',
    seoDescription:
      'Schneide ein Foto auf Pass- und Ausweisgrößen für die USA, die EU, das Vereinigte Königreich, Indien und weitere bei 300 dpi zu und lade einen druckfertigen 4×6- oder A4-Bogen herunter. Läuft in deinem Browser.',
    emptyTitle: 'Foto von vorne auswählen',
    emptyDescription: 'Einfarbiger heller Hintergrund, Kopf gerade. Dann Land und Größe wählen.',
  },
  'image-beautify': {
    title: 'Screenshot-Verschönerer',
    shortTitle: 'Verschönern',
    description: 'Screenshots mit Farbverlauf, Rand, runden Ecken und weichem Schatten einrahmen.',
    seoTitle: 'Screenshot-Verschönerer: Hintergründe, Schatten und Rahmen',
    seoDescription:
      'Gib Screenshots den letzten Schliff: Farbverlauf als Hintergrund, Rand, runde Ecken, Schatten und optional eine Fensterleiste. Läuft in deinem Browser.',
    emptyTitle: 'Screenshot auswählen',
    emptyDescription: 'Wir rahmen ihn mit Hintergrund, Schatten und runden Ecken ein.',
  },
  'image-annotate': {
    title: 'Bild beschriften',
    shortTitle: 'Beschriften',
    description: 'Pfeile, Rahmen, Text und nummerierte Schritte zu Screenshots und Fotos hinzufügen.',
    seoTitle: 'Screenshots beschriften: Pfeile, Rahmen, Text und Schritte',
    seoDescription:
      'Markiere einen Screenshot oder ein Foto mit Pfeilen, Rechtecken, Hervorhebungen, Text, nummerierten Schritten und Freihandzeichnung. Läuft in deinem Browser, nichts wird hochgeladen.',
    emptyTitle: 'Bild zum Markieren auswählen',
    emptyDescription: 'Dann Pfeile, Rahmen, Text und nummerierte Schritte hinzufügen.',
  },
  'pdf-merge': {
    title: 'PDF zusammenfügen',
    shortTitle: 'Zusammenfügen',
    description: 'PDFs in beliebiger Reihenfolge zu einer Datei kombinieren. Lesezeichen bleiben erhalten.',
    seoTitle: 'PDF-Dateien zusammenfügen: kostenlos, privat, im Browser',
    seoDescription:
      'Kombiniere PDFs per Drag-and-drop in beliebiger Reihenfolge. Lesezeichen bleiben erhalten, und du kannst pro Datei eines hinzufügen. Dateien verlassen nie dein Gerät.',
    emptyTitle: 'PDFs zum Zusammenfügen auswählen',
    emptyDescription: 'Füge zwei oder mehr Dateien hinzu und ziehe sie in die gewünschte Reihenfolge.',
  },
  'pdf-split': {
    title: 'PDF teilen',
    shortTitle: 'Teilen',
    description: 'Ein PDF in mehrere Dateien aufteilen: alle N Seiten oder genau dort, wo du willst.',
    seoTitle: 'PDF teilen: alle N Seiten oder nach eigenen Bereichen',
    seoDescription:
      'Teile ein PDF alle N Seiten, nach eigenen Bereichen oder per Klick zwischen den Seiten. Läuft komplett in deinem Browser.',
    emptyTitle: 'PDF zum Teilen auswählen',
    emptyDescription: 'Sieh dir jede Seite in der Vorschau an und teile in beliebig viele Dateien.',
  },
  'pdf-extract': {
    title: 'Seiten extrahieren',
    shortTitle: 'Extrahieren',
    description: 'Seiten als neues PDF speichern oder die unerwünschten entfernen.',
    seoTitle: 'PDF-Seiten extrahieren oder entfernen',
    seoDescription:
      'Wähle Seiten zum Behalten oder Löschen per Klick oder durch Eingabe von Bereichen wie 1-3, 8, 10-z. Dateien verlassen nie dein Gerät.',
    emptyTitle: 'PDF zum Extrahieren auswählen',
    emptyDescription: 'Seiten anklicken oder Bereiche wie 1-3, 8, 10-z eingeben.',
  },
  'pdf-organize': {
    title: 'Seiten drehen und umordnen',
    shortTitle: 'Organisieren',
    description: 'Seiten drehen und in eine neue Reihenfolge ziehen. Nichts verlässt dein Gerät.',
    seoTitle: 'PDF-Seiten drehen und umordnen: kostenlos, im Browser',
    seoDescription:
      'Drehe einzelne PDF-Seiten oder das ganze Dokument und ziehe Seiten in eine neue Reihenfolge. Links, Formulare und Lesezeichen bleiben erhalten. Dateien verlassen nie dein Gerät.',
    emptyTitle: 'PDF zum Organisieren auswählen',
    emptyDescription: 'Sieh dir jede Seite in der Vorschau an, dann drehen oder in die gewünschte Reihenfolge ziehen.',
  },
  'pdf-compress': {
    title: 'PDF komprimieren',
    shortTitle: 'Komprimieren',
    description: 'PDFs verkleinern, ohne dass Text unscharf oder unauffindbar wird.',
    seoTitle: 'PDF komprimieren: kleinere Dateien, scharfer Text',
    seoDescription:
      'Verkleinere PDFs nach Qualitätsstufe oder auf eine Zielgröße. Text bleibt scharf und durchsuchbar. Läuft komplett in deinem Browser.',
    emptyTitle: 'PDF zum Komprimieren auswählen',
    emptyDescription: 'Bilder werden neu kodiert und Schriften gekürzt: Text bleibt scharf und auswählbar.',
  },
  'pdf-from-images': {
    title: 'Bilder zu PDF',
    shortTitle: 'Aus Bildern',
    description: 'Fotos und Scans zu einem PDF kombinieren: Seitengröße, Ränder und Reihenfolge wählbar.',
    seoTitle: 'Bilder zu PDF: JPG, PNG und WebP in einem PDF',
    seoDescription:
      'Wandle JPG, PNG, WebP und andere Bilder in ein einziges PDF um. Ordne Seiten neu, wähle A4, Letter oder an das Bild anpassen und lege Ränder fest. Dateien verlassen nie dein Gerät.',
    emptyTitle: 'Bilder für das PDF auswählen',
    emptyDescription: 'Füge Fotos oder Scans hinzu und ziehe sie in die Seitenreihenfolge.',
  },
  'pdf-to-images': {
    title: 'PDF zu Bildern',
    shortTitle: 'Zu Bildern',
    description: 'PDF-Seiten als scharfe PNG- oder JPG-Bilder speichern, alle oder nur ausgewählte.',
    seoTitle: 'PDF zu JPG und PNG: Seiten als Bilder exportieren',
    seoDescription:
      'Konvertiere PDF-Seiten mit bis zu 300 dpi in PNG oder JPG. Exportiere alle Seiten oder einen Bereich als ZIP. Läuft komplett in deinem Browser.',
    emptyTitle: 'PDF zum Exportieren auswählen',
    emptyDescription: 'Jede Seite wird zu einem Bild, das du herunterladen kannst.',
  },
  'pdf-sign': {
    title: 'PDF unterschreiben',
    shortTitle: 'Unterschreiben',
    description: 'Unterschrift zeichnen, tippen oder hochladen und an beliebiger Stelle der Seite platzieren.',
    seoTitle: 'PDF online unterschreiben: Unterschrift zeichnen, tippen oder hochladen',
    seoDescription:
      'Unterschreibe ein PDF, indem du deine Unterschrift zeichnest, tippst oder hochlädst, und ziehe sie dann an die richtige Stelle und passe die Größe an. Dein Dokument verlässt nie dein Gerät.',
    emptyTitle: 'PDF zum Unterschreiben auswählen',
    emptyDescription: 'Erstelle deine Unterschrift und setze sie auf die Seite.',
  },
  'pdf-annotate': {
    title: 'PDF ausfüllen und kommentieren',
    shortTitle: 'Kommentieren',
    description: 'In Formulare tippen, Kästchen abhaken, hervorheben und Formen in beliebigen PDFs zeichnen.',
    seoTitle: 'PDF ausfüllen und kommentieren: Text, Häkchen, Hervorhebungen',
    seoDescription:
      'Füge einem PDF Text, Häkchen, Hervorhebungen, Rechtecke, Ellipsen, Pfeile und Linien hinzu. Fülle ein Formular ohne Felder aus. Läuft komplett in deinem Browser.',
    emptyTitle: 'PDF zum Ausfüllen oder Markieren auswählen',
    emptyDescription: 'Klicken, um Text und Häkchen hinzuzufügen, ziehen zum Hervorheben oder Zeichnen.',
  },
  'pdf-redact': {
    title: 'PDF schwärzen',
    shortTitle: 'Schwärzen',
    description: 'Text und Bilder unter schwarzen Balken dauerhaft entfernen, nicht nur überdecken.',
    seoTitle: 'PDF schwärzen: sensible Texte dauerhaft entfernen',
    seoDescription:
      'Zeichne Rahmen über Namen, Nummern und Bilder in einem PDF und entferne, was darunter liegt, für immer. Der Text wird aus der Datei gelöscht, nicht nur verdeckt. Läuft in deinem Browser.',
    emptyTitle: 'PDF zum Schwärzen auswählen',
    emptyDescription: 'Zeichne Rahmen über das, was verborgen werden soll. Es wird dauerhaft aus der Datei entfernt.',
  },
  'creator-carousel': {
    title: 'Nahtloser Karussell-Ersteller',
    shortTitle: 'Karussell',
    description: 'Fotos nebeneinander anordnen oder ein Panorama teilen: zu Instagram-Folien, die ineinander übergehen.',
    seoTitle: 'Nahtloser Instagram-Karussell-Ersteller: kostenlos, im Browser',
    seoDescription:
      'Erstelle ein nahtloses Instagram-Karussell: Teile ein Panorama oder platziere Fotos über mehrere Folien, sodass sie beim Wischen zusammenpassen. Exportiert 1080-px-Folien in der richtigen Reihenfolge. Nichts wird hochgeladen.',
    emptyTitle: 'Fotos für dein Karussell hierher ziehen',
    emptyDescription: 'Mehrere Fotos laufen nebeneinander über die Folien, ein breites Foto wird zum Panorama.',
  },
};
