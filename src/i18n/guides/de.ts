import { formatBytes } from '@/lib/format';
import { IMAGES_PER_HOUR, MAX_IMAGE_BATCH, MAX_IMAGE_BYTES } from '@/lib/limits';
import type { Faq, ToolContent } from '@/lib/tool-content';
import type { ToolId } from '@/lib/tools';

const NO_UPLOAD = 'Nein. Alles läuft in deinem Browser, die Datei verlässt also nie dein Gerät.';
const PDF_LOCAL = 'Nein. Das läuft in deinem Browser, und das PDF verlässt nie dein Gerät.';
const IN_MEMORY = `Bilder werden auf dem Server im Arbeitsspeicher verarbeitet und verworfen, sobald du das Ergebnis hast. Sie werden nie auf die Festplatte geschrieben oder aufbewahrt. Du kannst bis zu ${MAX_IMAGE_BATCH} Bilder pro Stapel verarbeiten, je ${formatBytes(MAX_IMAGE_BYTES)}, und ${IMAGES_PER_HOUR} pro Stunde.`;

export const deGuides: Record<ToolId, ToolContent> = {
  'image-compress': {
    summary: `Filemite komprimiert PNG-, JPEG-, WebP- und HEIC-Bilder kostenlos, ohne Anmeldung und ohne Wasserzeichen. Wähle Beste, Ausgewogen oder Kleinste, ziehe bis zu ${MAX_IMAGE_BATCH} Bilder hinein und lade kleinere Dateien herunter, die gleich aussehen. Bilder werden im Arbeitsspeicher verarbeitet und nie gespeichert.`,
    steps: [
      'Ziehe deine Bilder auf die Seite oder wähle sie auf deinem Gerät aus.',
      'Wähle Beste, Ausgewogen oder Kleinste, ändere bei Bedarf das Ausgabeformat und prüfe die Größe vorher und nachher.',
      'Lade jedes komprimierte Bild einzeln herunter oder alle zusammen.',
    ],
    faqs: [
      {
        question: 'Wie verkleinere ich ein Bild, ohne Qualität zu verlieren?',
        answer:
          'Beginne mit der Stufe Ausgewogen und behalte das Originalformat bei, oder wechsle zu WebP für kleinere Dateien. Filemite zeigt die Original- und die komprimierte Größe, damit du die kleinste Datei wählen kannst, die noch gut aussieht.',
      },
      {
        question: 'Speichert Filemite meine Bilder?',
        answer: `Bilder bis ${formatBytes(MAX_IMAGE_BYTES)} werden auf dem Server im Arbeitsspeicher verarbeitet und verworfen, sobald du das Ergebnis hast. Sie werden nie auf die Festplatte geschrieben oder aufbewahrt. Größere Bilder werden stattdessen in deinem Browser komprimiert und nie hochgeladen, das Ergebnis kann dann etwas größer ausfallen. Du kannst bis zu ${MAX_IMAGE_BATCH} Bilder pro Stapel hinzufügen.`,
      },
      {
        question: 'Kann ich HEIC-Fotos von meinem iPhone komprimieren?',
        answer:
          'Ja. HEIC- und HEIF-Dateien werden als Eingabe akzeptiert. Mit beibehaltenem Originalformat werden sie zu JPEG, oder du wählst WebP, JPEG oder PNG.',
      },
    ],
  },
  'image-resize': {
    summary:
      'Filemite skaliert Bilder kostenlos auf exakte Pixelmaße oder auf fertige Social-Media-Vorgaben. Wähle Füllen, Einpassen, Anpassen oder Strecken und lade das Ergebnis herunter. Bilder werden im Arbeitsspeicher verarbeitet und nie gespeichert.',
    steps: [
      'Füge das Bild hinzu, dessen Größe du ändern möchtest.',
      'Gib Breite und Höhe ein oder wähle eine Vorgabe wie Quadrat, Story, Full HD, Link-Vorschau, Vorschaubild oder Halbe Größe.',
      'Wähle, wie das Bild eingepasst werden soll, und lade die skalierte Datei herunter.',
    ],
    faqs: [
      {
        question: 'Wie ändere ich ein Bild auf eine exakte Größe in Pixeln?',
        answer:
          'Gib die gewünschte Breite und Höhe ein und wähle einen Anpassungsmodus. Füllen füllt den Rahmen und beschneidet die Ränder, Einpassen zeigt das ganze Bild im Rahmen mit transparenter Auffüllung, Strecken füllt die exakte Größe und ignoriert die ursprüngliche Form, und Anpassen verkleinert das Bild so, dass es ohne Auffüllung in die Größe passt.',
      },
      { question: 'Wird mein Bild beim Skalieren hochgeladen?', answer: IN_MEMORY },
    ],
  },
  'image-crop': {
    summary:
      'Filemite findet das Motiv eines Fotos und schneidet es in einem Durchgang für quadratische Beiträge, Hochformat-Beiträge, Stories, Link-Vorschauen und Breitbild zu. Es läuft in deinem Browser, das Foto wird also nie hochgeladen.',
    steps: [
      'Füge ein Foto hinzu.',
      'Hake die gewünschten Formate an: Quadrat, Hochformat, Story oder Reel, Link-Vorschau oder Breitbild.',
      'Lade die Zuschnitte einzeln herunter oder alle als ZIP.',
    ],
    faqs: [
      {
        question: 'Wie entscheidet der intelligente Zuschnitt, was erhalten bleibt?',
        answer:
          'Er erkennt das Motiv anhand von Hauttönen, Kanten und Sättigung und zentriert jeden Zuschnitt darauf. Zuschnitte werden nie über die Auflösung des Originalfotos hinaus vergrößert.',
      },
      { question: 'Wird mein Foto beim Zuschneiden hochgeladen?', answer: NO_UPLOAD },
    ],
  },
  'image-rotate': {
    summary:
      'Filemite dreht Fotos nach links oder rechts und spiegelt sie horizontal oder vertikal, und speichert sie dann in voller Auflösung. Es läuft in deinem Browser, das Foto wird also nie hochgeladen.',
    steps: [
      'Füge ein Foto hinzu.',
      'Drehe es nach links oder rechts oder spiegle es horizontal oder vertikal.',
      'Lade das korrigierte Bild herunter.',
    ],
    faqs: [
      {
        question: 'Wie korrigiere ich ein Foto, das seitlich oder auf dem Kopf steht?',
        answer:
          'Füge das Foto hinzu, drehe es in 90-Grad-Schritten, bis es aufrecht steht, und speichere es. Die gespeicherte Datei ist wirklich gedreht und sieht deshalb in jeder App richtig aus.',
      },
      {
        question: 'Verschlechtert das Drehen die Qualität meines Fotos?',
        answer: `Gespeichert wird in voller Auflösung im Originalformat (GIF und AVIF werden zu PNG). ${NO_UPLOAD}`,
      },
    ],
  },
  'image-redact': {
    summary:
      'Filemite verbirgt Gesichter, Kennzeichen, Namen und Nummern in einem Bild mit einem Block, Verpixelung oder Unschärfe. Zeichne einen Rahmen über jeden Bereich und lade das Ergebnis herunter. Es läuft in deinem Browser, das Bild verlässt also nie dein Gerät.',
    steps: [
      'Füge das Bild hinzu.',
      'Zeichne einen Rahmen über jedes Gesicht, jeden Namen oder jede Nummer, die du verbergen möchtest.',
      'Wähle Block, Verpixelung oder Unschärfe und lade das Bild herunter.',
    ],
    faqs: [
      {
        question: 'Wie verwische ich ein Gesicht oder Text in einem Screenshot?',
        answer:
          'Füge den Screenshot hinzu, zeichne einen Rahmen über den Bereich, wähle Unschärfe und speichere. Bei sensiblem Text ist ein schwarzer Block oder starke Verpixelung sicherer als eine leichte Unschärfe.',
      },
      { question: 'Wird mein Bild hochgeladen, um Teile davon zu verbergen?', answer: NO_UPLOAD },
    ],
  },
  'image-watermark': {
    summary:
      'Filemite fügt deinen Fotos ein Text- oder Logo-Wasserzeichen hinzu, einmalig oder gekachelt über das ganze Bild. Du steuerst Größe, Deckkraft, Position und Winkel. Es läuft in deinem Browser, es wird also nichts hochgeladen.',
    steps: [
      'Füge ein Foto hinzu.',
      'Gib deinen Text ein oder lade ein Logo hoch.',
      'Stelle Größe, Deckkraft, Position und Winkel ein und lade das Bild mit Wasserzeichen herunter.',
    ],
    faqs: [
      {
        question: 'Wie füge ich einem Foto kostenlos ein Wasserzeichen hinzu?',
        answer:
          'Füge das Foto hinzu, gib Text ein oder lade ein Logo hoch, passe Deckkraft und Position an und speichere. Filemite fügt kein eigenes Wasserzeichen hinzu.',
      },
      {
        question: 'Kann ich ein Wasserzeichen über das ganze Bild kacheln?',
        answer: 'Ja. Wechsle zu einem gekachelten Layout, um das Wasserzeichen über das Bild zu wiederholen, und lege den gewünschten Winkel fest.',
      },
    ],
  },
  'image-scrub': {
    summary:
      'Filemite entfernt EXIF-Daten, GPS-Standort und Kameradetails aus Fotos, damit du sie teilen kannst, ohne zu verraten, wo sie aufgenommen wurden. Bilder werden im Arbeitsspeicher verarbeitet und nie gespeichert.',
    steps: [
      'Füge die Fotos hinzu, die du bereinigen möchtest.',
      'Starte das Entfernen der Metadaten.',
      'Lade die sauberen Kopien herunter. Deine Originale bleiben unverändert.',
    ],
    faqs: [
      {
        question: 'Wie entferne ich Standortdaten aus einem Foto?',
        answer:
          'Füge das Foto zu Filemite hinzu und lade die bereinigte Kopie herunter. GPS-Koordinaten, Kameramodell, Zeitstempel und weitere EXIF-Felder werden aus der neuen Datei entfernt.',
      },
      { question: 'Behält Filemite meine Fotos?', answer: IN_MEMORY },
    ],
  },
  'image-palette': {
    summary:
      'Filemite findet die dominanten Farben eines beliebigen Bildes und lässt dich sie als HEX-, RGB- oder HSL-Werte oder als CSS-Variablen kopieren. Es läuft in deinem Browser, das Bild wird also nie hochgeladen.',
    steps: [
      'Füge ein Bild hinzu.',
      'Sieh dir die extrahierten Farben an.',
      'Wähle HEX, RGB oder HSL und kopiere eine einzelne Farbe oder die ganze Palette als CSS-Variablen.',
    ],
    faqs: [
      {
        question: 'Wie bekomme ich die HEX-Codes der Farben in einem Bild?',
        answer: 'Füge das Bild hinzu, und Filemite listet seine dominanten Farben mit HEX-Codes auf. Klicke auf eine Farbe, um sie zu kopieren.',
      },
      { question: 'Wird mein Bild hochgeladen, um seine Farben zu finden?', answer: NO_UPLOAD },
    ],
  },
  'image-favicon': {
    summary:
      'Filemite macht aus einem Bild ein komplettes Favicon-Set: PNGs von 16 bis 256 Pixeln, eine favicon.ico mit mehreren Größen und ein Apple Touch Icon. Bilder werden im Arbeitsspeicher verarbeitet und nie gespeichert.',
    steps: [
      'Füge ein quadratisches Logo oder Icon hinzu.',
      'Erzeuge das Favicon-Set.',
      'Lade die Dateien herunter und binde sie in deine Website ein.',
    ],
    faqs: [
      {
        question: 'Welche Größen braucht ein Favicon?',
        answer:
          'Eine favicon.ico mit Icons in 16, 32 und 48 Pixeln deckt Browser ab, und ein Apple Touch Icon deckt die Home-Bildschirme von iPhone und iPad ab. Filemite erstellt diese und PNGs bis 256 Pixel in einem Rutsch.',
      },
      { question: 'Behält Filemite mein Logo?', answer: IN_MEMORY },
    ],
  },
  'image-convert': {
    summary: `Filemite konvertiert HEIC zu JPG, PNG zu WebP, WebP zu PNG und mehr, bis zu ${MAX_IMAGE_BATCH} Bilder auf einmal. Bilder werden im Arbeitsspeicher verarbeitet und nie gespeichert.`,
    steps: [
      'Füge deine Bilder hinzu. HEIC, PNG, JPEG und WebP werden akzeptiert.',
      'Wähle JPG, PNG oder WebP als Ausgabeformat.',
      'Lade die konvertierten Bilder herunter.',
    ],
    faqs: [
      {
        question: 'Wie konvertiere ich HEIC zu JPG?',
        answer:
          'Füge die HEIC-Fotos hinzu, wähle JPG als Ausgabeformat und lade die konvertierten Dateien herunter. Das funktioniert mit Fotos, die auf einem iPhone aufgenommen wurden.',
      },
      {
        question: 'Zwischen welchen Formaten kann ich konvertieren?',
        answer: 'Du kannst HEIC, PNG, JPEG und WebP in JPG, PNG oder WebP umwandeln.',
      },
      { question: 'Speichert Filemite meine Bilder?', answer: IN_MEMORY },
    ],
  },
  'image-collage': {
    summary:
      'Filemite kombiniert Fotos zu einem einzigen Bild mit einem Raster-, Feature-, Zeilen- oder Spaltenlayout, mit Abstand, runden Ecken und einer Hintergrundfarbe deiner Wahl. Es läuft in deinem Browser, es wird also nichts hochgeladen.',
    steps: [
      'Füge deine Fotos hinzu.',
      'Wähle ein Layout und passe Abstand, Ecken und Hintergrund an.',
      'Lade die Collage herunter.',
    ],
    faqs: [
      {
        question: 'Wie setze ich mehrere Fotos in einem Bild zusammen?',
        answer: 'Füge die Fotos hinzu, wähle ein Raster-, Feature-, Zeilen- oder Spaltenlayout und lade das kombinierte Bild herunter.',
      },
      { question: 'Werden meine Fotos für eine Collage hochgeladen?', answer: NO_UPLOAD },
    ],
  },
  'creator-carousel': {
    summary:
      'Filemite erstellt nahtlose Instagram-Karussells: ein breites Bild, in gleiche Folien geschnitten, die beim Wischen exakt aneinanderpassen. Platziere mehrere Fotos Kante an Kante, sodass jedes von einer Folie in die nächste übergeht, teile ein Panorama oder setze Fotos frei. Es läuft in deinem Browser, es wird also nichts hochgeladen.',
    steps: [
      'Füge ein breites Foto für ein Panorama oder mehrere Fotos zum Anordnen hinzu.',
      'Wähle die Anzahl und Form der Folien und ziehe die Fotokarten in die gewünschte Reihenfolge.',
      'Lade die nummerierten Folien herunter und poste sie in dieser Reihenfolge auf Instagram.',
    ],
    faqs: [
      {
        question: 'Was ist ein nahtloses Karussell?',
        answer:
          'Es ist ein Karussell-Beitrag, dessen Folien zu einem langen Bild verschmelzen. Instagram zeigt Folien Kante an Kante, ein Foto über dem Schnitt zwischen zwei Folien wirkt beim Wischen von einer zur nächsten also ununterbrochen.',
      },
      {
        question: 'Welche Größe haben die Folien?',
        answer:
          'Jede Folie ist 1080 Pixel breit: 1080 × 1350 für 4:5, 1080 × 1440 für 3:4 oder 1080 × 1080 für quadratisch. Alle Folien eines Beitrags haben dieselbe Form, weil Instagram alle Folien auf die Form der ersten zuschneidet.',
      },
      {
        question: 'Wie viele Folien kann ich erstellen?',
        answer:
          'Von 2 bis 10. Die Dateien sind nummeriert (carousel-01.jpg, carousel-02.jpg usw.), damit du sie in der richtigen Reihenfolge zu Instagram hinzufügen kannst.',
      },
      { question: 'Werden meine Fotos hochgeladen?', answer: NO_UPLOAD },
    ],
  },
  'image-gif': {
    summary:
      'Filemite erstellt aus einer Reihe von Bildern ein animiertes GIF. Ziehe die Einzelbilder in die richtige Reihenfolge, stelle Tempo und Größe ein und wähle, ob es in Schleife läuft oder hin und her springt. Du kannst 2 bis 40 Bilder verwenden. Es läuft in deinem Browser, es wird also nichts hochgeladen.',
    steps: [
      'Füge die Bilder hinzu, die deine Einzelbilder werden sollen.',
      'Ziehe sie in Reihenfolge und stelle Verzögerung, Größe (240, 480 oder 720 Pixel) und Wiederholung ein.',
      'Lade das GIF herunter.',
    ],
    faqs: [
      {
        question: 'Wie erstelle ich ein GIF aus Fotos?',
        answer: 'Füge die Fotos in der gewünschten Reihenfolge hinzu, stelle die Verzögerung zwischen den Einzelbildern ein und lade das animierte GIF herunter.',
      },
      { question: 'Werden meine Bilder für das GIF hochgeladen?', answer: NO_UPLOAD },
    ],
  },
  'image-passport': {
    summary:
      'Filemite schneidet ein Foto bei 300 dpi auf Pass- und Ausweisgrößen für die USA, die EU, das Vereinigte Königreich, Indien, Kanada, Australien, China und Japan oder auf eine eigene Größe zu und legt dann einen druckfertigen 4×6-, 5×7- oder A4-Bogen an. Es läuft in deinem Browser, dein Foto wird also nie hochgeladen.',
    steps: [
      'Füge ein Porträtfoto hinzu.',
      'Wähle das Land oder die Ausweisgröße und ziehe und zoome das Foto, um dein Gesicht in der Führung zu zentrieren.',
      'Lade das einzelne Foto oder einen druckfertigen 4×6-, 5×7- oder A4-Bogen herunter.',
    ],
    faqs: [
      {
        question: 'Wie mache ich zu Hause ein Passfoto?',
        answer:
          'Mache ein Foto von vorne vor einem einfarbigen Hintergrund, wähle in Filemite dein Land, passe den Zuschnitt an und drucke den Bogen auf Fotopapier. Prüfe die Vorgaben deiner ausstellenden Behörde zu Hintergrund und Gesichtsausdruck.',
      },
      { question: 'Wird mein Foto hochgeladen?', answer: NO_UPLOAD },
    ],
  },
  'image-beautify': {
    summary:
      'Filemite gibt Screenshots den letzten Schliff mit Farbverlauf als Hintergrund, Rand, runden Ecken, Schatten und optional einer Fensterleiste. Es läuft in deinem Browser, es wird also nichts hochgeladen.',
    steps: [
      'Füge einen Screenshot hinzu.',
      'Wähle Hintergrund, Rand, Ecken und Schatten.',
      'Lade das eingerahmte Bild herunter.',
    ],
    faqs: [
      {
        question: 'Wie füge ich einem Screenshot einen Hintergrund hinzu?',
        answer: 'Füge den Screenshot hinzu, wähle einen Farbverlauf, stelle Rand und Eckenradius ein und lade das neue Bild herunter.',
      },
      { question: 'Wird mein Screenshot hochgeladen?', answer: NO_UPLOAD },
    ],
  },
  'image-annotate': {
    summary:
      'Filemite markiert Screenshots und Fotos mit Pfeilen, Rechtecken, Hervorhebungen, Text, nummerierten Schritten und Freihandzeichnung. Es läuft in deinem Browser, es wird also nichts hochgeladen.',
    steps: [
      'Füge einen Screenshot oder ein Foto hinzu.',
      'Wähle ein Werkzeug und zeichne oder tippe auf dem Bild.',
      'Lade das beschriftete Bild herunter.',
    ],
    faqs: [
      {
        question: 'Wie füge ich einem Screenshot Pfeile und Text hinzu?',
        answer: 'Füge den Screenshot hinzu, wähle das Pfeil- oder Textwerkzeug, klicke an die gewünschte Stelle und lade das Ergebnis herunter.',
      },
      { question: 'Wird mein Screenshot hochgeladen?', answer: NO_UPLOAD },
    ],
  },
  'pdf-merge': {
    summary:
      'Filemite fügt PDFs in beliebiger Reihenfolge zu einer Datei zusammen. Lesezeichen bleiben erhalten, und du kannst für jede Datei ein Lesezeichen hinzufügen. Links und Formularfelder in den PDFs werden nicht übernommen. Dateien werden auf deinem Gerät verarbeitet und nie hochgeladen.',
    steps: [
      'Füge die PDFs hinzu, die du kombinieren möchtest.',
      'Ziehe sie in die gewünschte Reihenfolge.',
      'Lade das zusammengefügte PDF herunter.',
    ],
    faqs: [
      {
        question: 'Wie kombiniere ich PDF-Dateien kostenlos?',
        answer: 'Füge die PDFs hinzu, ziehe sie in Reihenfolge und lade eine zusammengefügte Datei herunter. Es gibt keine Anmeldung und kein Wasserzeichen.',
      },
      {
        question: 'Bleiben beim Zusammenfügen Links und Formularfelder erhalten?',
        answer:
          'Beim Zusammenfügen bleiben die Lesezeichen jeder Datei erhalten, aber Links und ausfüllbare Formularfelder in den PDFs werden nicht in die zusammengefügte Datei übernommen. Wenn du sie brauchst, fülle das zusammengefügte PDF danach aus oder verlinke es.',
      },
      {
        question: 'Werden meine PDFs beim Zusammenfügen hochgeladen?',
        answer: 'Nein. Das Zusammenfügen läuft in deinem Browser, deine Dokumente verlassen also nie dein Gerät.',
      },
    ],
  },
  'pdf-split': {
    summary:
      'Filemite teilt ein PDF alle N Seiten, nach eigenen Seitenbereichen oder dort, wo du zwischen Seiten klickst. Es läuft in deinem Browser, dein Dokument wird also nie hochgeladen.',
    steps: [
      'Füge das PDF hinzu.',
      'Wähle, wie geteilt wird: alle N Seiten, nach eigenen Bereichen oder zwischen Seiten.',
      'Lade die neuen Dateien herunter.',
    ],
    faqs: [
      {
        question: 'Wie teile ich ein PDF in einzelne Dateien?',
        answer: 'Füge das PDF hinzu und wähle eine Teilungsregel, etwa alle 5 Seiten oder Bereiche wie 1-3, 4-8. Lade dann die Ergebnisse herunter.',
      },
      { question: 'Wird mein PDF hochgeladen?', answer: 'Nein. Das Teilen läuft in deinem Browser, und das PDF verlässt nie dein Gerät.' },
    ],
  },
  'pdf-extract': {
    summary:
      'Filemite speichert ausgewählte Seiten eines PDFs als neue Datei oder entfernt die Seiten, die du nicht möchtest. Wähle Seiten per Klick oder durch Eingabe von Bereichen aus. Es läuft in deinem Browser, dein Dokument wird also nie hochgeladen.',
    steps: [
      'Füge das PDF hinzu.',
      'Klicke auf die Seiten, die du behalten oder löschen möchtest, oder gib Bereiche wie 1-3, 8, 10-z ein.',
      'Lade das neue PDF herunter.',
    ],
    faqs: [
      {
        question: 'Wie lösche ich Seiten aus einem PDF?',
        answer: 'Füge das PDF hinzu, wähle die zu entfernenden Seiten aus und lade das Ergebnis herunter. Die Originaldatei bleibt unverändert.',
      },
      { question: 'Wird mein PDF hochgeladen?', answer: PDF_LOCAL },
    ],
  },
  'pdf-organize': {
    summary:
      'Filemite dreht einzelne PDF-Seiten oder das ganze Dokument und lässt dich Seiten in eine neue Reihenfolge ziehen. Links und Formularfelder bleiben erhalten. Es läuft in deinem Browser, dein Dokument wird also nie hochgeladen.',
    steps: [
      'Füge das PDF hinzu.',
      'Drehe Seiten und ziehe sie in die gewünschte Reihenfolge.',
      'Lade das neu geordnete PDF herunter.',
    ],
    faqs: [
      {
        question: 'Wie drehe ich eine einzelne Seite eines PDFs?',
        answer: 'Füge das PDF hinzu, drehe nur diese Seite und speichere. Du kannst auch alle Seiten auf einmal drehen.',
      },
      { question: 'Wird mein PDF hochgeladen?', answer: PDF_LOCAL },
    ],
  },
  'pdf-compress': {
    summary:
      'Filemite verkleinert PDFs nach Komprimierungsstufe oder auf eine Zielgröße und hält dabei den Text scharf und durchsuchbar. Es läuft in deinem Browser, dein Dokument wird also nie hochgeladen.',
    steps: [
      'Füge das PDF hinzu.',
      'Wähle Leicht, Ausgewogen oder Stark oder gib eine Zielgröße ein.',
      'Lade das kleinere PDF herunter und prüfe die eingesparte Größe.',
    ],
    faqs: [
      {
        question: 'Wie verkleinere ich ein PDF?',
        answer:
          'Füge das PDF hinzu und wähle Leicht, Ausgewogen oder Stark oder gib eine Zielgröße ein. Filemite komprimiert die enthaltenen Bilder neu und hält Text und Vektorgrafiken scharf und durchsuchbar.',
      },
      {
        question: 'Ist es sicher, hier ein vertrauliches PDF zu komprimieren?',
        answer: 'Ja. Die Komprimierung läuft in deinem Browser, Verträge, Ausweise und andere sensible PDFs werden also nie hochgeladen.',
      },
    ],
  },
  'pdf-from-images': {
    summary:
      'Filemite macht aus JPG, PNG, WebP und anderen Bildern ein einziges PDF. Ordne die Seiten neu, wähle A4, Letter oder an das Bild anpassen und lege Ränder fest. Du kannst bis zu 50 Bilder hinzufügen. Es läuft in deinem Browser, deine Dateien werden also nie hochgeladen.',
    steps: [
      'Füge deine Bilder oder Scans hinzu.',
      'Ordne sie neu und wähle Seitengröße und Ränder.',
      'Lade das PDF herunter.',
    ],
    faqs: [
      {
        question: 'Wie konvertiere ich JPG zu PDF?',
        answer: 'Füge die JPG-Dateien hinzu, bringe sie in Reihenfolge, wähle eine Seitengröße und lade ein PDF herunter.',
      },
      { question: 'Werden meine Bilder hochgeladen?', answer: NO_UPLOAD },
    ],
  },
  'pdf-to-images': {
    summary:
      'Filemite speichert PDF-Seiten als PNG- oder JPG-Bilder mit bis zu 300 dpi. Exportiere jede Seite oder einen Bereich; mehrere Seiten kommen als ZIP. Es läuft in deinem Browser, dein Dokument wird also nie hochgeladen.',
    steps: [
      'Füge das PDF hinzu.',
      'Wähle PNG oder JPG, die Auflösung (72, 150 oder 300 dpi) und welche Seiten exportiert werden.',
      'Lade das Bild herunter, oder ein ZIP, wenn du mehrere Seiten exportierst.',
    ],
    faqs: [
      {
        question: 'Wie konvertiere ich ein PDF zu JPG?',
        answer: 'Füge das PDF hinzu, wähle JPG, wähle Seiten und Auflösung und lade die Bilder herunter. Mehrere Seiten kommen als ZIP.',
      },
      { question: 'Wird mein PDF hochgeladen?', answer: PDF_LOCAL },
    ],
  },
  'pdf-sign': {
    summary:
      'Filemite unterschreibt ein PDF mit einer Unterschrift, die du zeichnest, tippst oder hochlädst und dann an die richtige Stelle ziehst und in der Größe anpasst. Dein Dokument wird nie hochgeladen.',
    steps: [
      'Füge das PDF hinzu.',
      'Zeichne, tippe oder lade deine Unterschrift hoch.',
      'Ziehe sie auf die Seite, passe die Größe an und lade das unterschriebene PDF herunter.',
    ],
    faqs: [
      {
        question: 'Wie unterschreibe ich ein PDF, ohne es zu drucken?',
        answer:
          'Füge das PDF hinzu, erstelle deine Unterschrift durch Zeichnen, Tippen oder Hochladen eines Bildes, platziere sie auf der Seite und lade die unterschriebene Datei herunter.',
      },
      {
        question: 'Ist es sicher, hier einen Vertrag zu unterschreiben?',
        answer:
          'Dein Dokument wird in deinem Browser verarbeitet und nie hochgeladen. Beachte, dass dies eine sichtbare Unterschrift hinzufügt und keine zertifikatsbasierte digitale Signatur ist.',
      },
    ],
  },
  'pdf-annotate': {
    summary:
      'Filemite fügt einem PDF Text, Häkchen, Hervorhebungen, Rechtecke, Ellipsen, Pfeile und Linien hinzu, sodass du ein Formular auch dann ausfüllen kannst, wenn es keine Formularfelder hat. Es läuft in deinem Browser, dein Dokument wird also nie hochgeladen.',
    steps: [
      'Füge das PDF hinzu.',
      'Wähle ein Werkzeug und klicke auf die Seite, um zu tippen oder zu zeichnen.',
      'Lade das kommentierte PDF herunter.',
    ],
    faqs: [
      {
        question: 'Wie fülle ich ein PDF-Formular ohne ausfüllbare Felder aus?',
        answer:
          'Füge das PDF hinzu, tippe mit dem Textwerkzeug dorthin auf die Seite, wo jede Antwort hingehört, hake Kästchen mit dem Häkchen-Werkzeug ab und speichere.',
      },
      { question: 'Wird mein PDF hochgeladen?', answer: PDF_LOCAL },
    ],
  },
  'pdf-redact': {
    summary:
      'Filemite entfernt Text und Bilder unter schwarzen Balken, die du auf ein PDF zeichnest, dauerhaft. Der Inhalt wird aus der Datei gelöscht, nicht nur überdeckt. Es läuft in deinem Browser, dein Dokument wird also nie hochgeladen.',
    steps: [
      'Füge das PDF hinzu.',
      'Zeichne Rahmen über die Namen, Nummern oder Bilder, die entfernt werden sollen.',
      'Lade das geschwärzte PDF herunter, in dem der verdeckte Inhalt für immer verschwunden ist.',
    ],
    faqs: [
      {
        question: 'Wie schwärze ich ein PDF richtig?',
        answer:
          'Verwende ein Werkzeug, das den Inhalt unter dem Balken löscht, statt nur eine Form darüberzulegen. Filemite entfernt den darunterliegenden Text und die Bilder aus der Datei, sodass sie nicht kopiert oder wiederhergestellt werden können.',
      },
      {
        question: 'Warum reicht ein schwarzes Rechteck nicht, um Text in einem PDF zu verbergen?',
        answer:
          'Eine darübergelegte Form lässt den Originaltext in der Datei, wo er sich weiterhin markieren, kopieren oder extrahieren lässt. Echtes Schwärzen entfernt ihn.',
      },
      { question: 'Wird mein PDF hochgeladen?', answer: PDF_LOCAL },
    ],
  },
};

export const deSiteFaqs: Faq[] = [
  {
    question: 'Was ist Filemite?',
    answer:
      'Filemite ist eine kostenlose Website mit kleinen, fokussierten Tools für Bilder und PDFs: Bilder komprimieren, konvertieren, skalieren, beschneiden, schwärzen und beschriften sowie PDFs zusammenfügen, teilen, unterschreiben, schwärzen und komprimieren. Es gibt keine Anmeldung und kein Wasserzeichen.',
  },
  {
    question: 'Ist Filemite wirklich kostenlos?',
    answer: 'Ja. Jedes Tool ist ohne Konto kostenlos nutzbar, und Filemite fügt deinen Dateien keine Wasserzeichen hinzu.',
  },
  {
    question: 'Werden meine Dateien hochgeladen oder gespeichert?',
    answer:
      'Die PDF-Tools und die meisten Bild-Tools laufen komplett in deinem Browser, diese Dateien verlassen also nie dein Gerät. Die Tools zum Komprimieren, Konvertieren, Skalieren, Entfernen von Metadaten und für Favicons verarbeiten Bilder auf dem Server im Arbeitsspeicher und verwerfen sie sofort. Nichts wird gespeichert.',
  },
  {
    question: 'Ist Filemite für sensible Dokumente sicher?',
    answer:
      'Die PDF-Tools, einschließlich Unterschreiben und Schwärzen, laufen auf deinem Gerät, Verträge, Ausweise und Finanzdokumente werden also nie hochgeladen.',
  },
  {
    question: 'Gibt es eine Dateigrößenbegrenzung?',
    answer: `PDFs dürfen je bis zu 250 MB groß sein. Bild-Tools, die auf dem Server laufen, nehmen ${MAX_IMAGE_BATCH} Bilder pro Stapel und ${formatBytes(MAX_IMAGE_BYTES)} pro Bild an, und jeder Besucher kann ${IMAGES_PER_HOUR} pro Stunde verarbeiten, damit der Dienst für alle schnell bleibt. Das Komprimieren-Tool verarbeitet größere Bilder stattdessen in deinem Browser.`,
  },
  {
    question: 'Ist der Quellcode verfügbar?',
    answer: 'Ja. Filemite ist Open Source unter der AGPL-3.0-Lizenz auf GitHub.',
  },
];
