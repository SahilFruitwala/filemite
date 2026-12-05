import type { ToolText } from '../index';

/** Japanese registry copy per tool. Longer guide copy (steps, FAQs) falls back to English for now. */
export const jaTools: Record<string, ToolText> = {
  'image-compress': {
    title: '画像を圧縮',
    shortTitle: '圧縮',
    description: 'PNG・JPEG・WebP・HEIC のファイルサイズを、見た目の劣化なしに小さくします。',
    seoTitle: '画像を無料でオンライン圧縮:PNG・JPEG・WebP・HEIC',
    seoDescription:
      '最大10枚の画像をまとめて圧縮。PNG・JPEG・WebP向けのスマートなプリセットで、HEIC入力にも対応。処理はメモリ上で行われ、保存されません。',
    emptyTitle: '圧縮する画像をドロップ',
    emptyDescription: '最大20枚まで追加できます。追加するとすぐに圧縮されます。',
  },
  'image-resize': {
    title: '画像のサイズ変更',
    shortTitle: 'サイズ変更',
    description: 'ピクセル数を指定、またはSNS・Web向けのプリセットから選べます。',
    seoTitle: '画像のサイズ変更（リサイズ）:ピクセル指定またはプリセット',
    seoDescription:
      '画像を正確なピクセル数やSNS向けサイズにリサイズ。カバー、収める、フィット、引き伸ばしの各モードに対応。',
    emptyTitle: 'サイズ変更する画像を選択',
    emptyDescription: '次にサイズを指定するか、プリセットを選びます。',
  },
  'image-crop': {
    title: 'スマート切り抜き',
    shortTitle: '切り抜き',
    description: '正方形・ストーリーズ・リンクプレビュー向けに、内容を判断して切り抜きます。',
    seoTitle: 'スマート切り抜き:内容に合わせて画像を自動で切り抜き',
    seoDescription:
      '写真の被写体を見つけ、Instagramの正方形・ストーリーズ・リンクプレビュー向けに自動で切り抜き。ブラウザ内で動作します。',
    emptyTitle: '被写体がはっきりした写真を選択',
    emptyDescription: '注目ポイントを見つけて、各フォーマットに合わせて切り抜きます。',
  },
  'image-rotate': {
    title: '画像を回転・反転',
    shortTitle: '回転',
    description: '写真を正しい向きに直したり、反転させたりして、元の解像度のまま保存します。',
    seoTitle: '画像を回転・反転(オンライン):無料・ブラウザ内で動作',
    seoDescription:
      '写真を左右に回転し、水平・垂直に反転。元の解像度で保存され、アップロードされません。すべてブラウザ内で完結します。',
    emptyTitle: '回転する画像を選択',
    emptyDescription: '回転や反転をして、元のサイズで保存します。',
  },
  'image-redact': {
    title: '画像のぼかし・墨消し',
    shortTitle: '墨消し',
    description: '顔・名前・番号を黒塗り、モザイク、ぼかしで隠します。',
    seoTitle: '画像の一部をぼかし・墨消し:プライベートにブラウザ内で',
    seoDescription:
      '顔、ナンバープレート、名前、番号の上に枠を描き、ベタ塗り・モザイク・ぼかしで隠します。画像は端末の外に出ません。',
    emptyTitle: '墨消しする画像を選択',
    emptyDescription: '隠したい部分の上に枠を描きます。',
  },
  'image-watermark': {
    title: '透かしを追加',
    shortTitle: '透かし',
    description: '写真にテキストやロゴを1つ、または全面に敷き詰めて重ねます。',
    seoTitle: '写真に透かしを追加:テキスト・ロゴ、ブラウザ内で',
    seoDescription:
      '画像にテキストやロゴの透かしを追加。サイズ、不透明度、位置、角度を調整でき、全面に敷き詰めることも可能。すべてブラウザ内で動作します。',
    emptyTitle: '透かしを入れる画像を選択',
    emptyDescription: 'テキストやロゴを追加して、好きな位置に配置します。',
  },
  'image-scrub': {
    title: 'メタデータを削除',
    shortTitle: '削除',
    description: '共有前にEXIF、GPS位置情報、カメラ情報を取り除きます。',
    seoTitle: '写真からEXIF・GPSメタデータを削除',
    seoDescription: '写真を共有する前に、EXIF、GPS位置情報、カメラの詳細情報を削除。数秒でクリーンなコピーが手に入ります。',
    emptyTitle: 'クリーンアップする写真を選択',
    emptyDescription: 'アップロードするとすぐに、共有しても安全なコピーができます。',
  },
  'image-palette': {
    title: 'カラーパレット',
    shortTitle: 'パレット',
    description: '画像の主要な色をHEXコードで取り出します。',
    seoTitle: '画像からカラーパレットを抽出',
    seoDescription:
      '画像の主要な色を見つけ、HEX・RGB・HSL、またはCSS変数としてコピー。ブラウザ内で動作します。',
    emptyTitle: '画像を選択',
    emptyDescription: '主要な色がすぐに表示されます。クリックでコピーできます。',
  },
  'image-favicon': {
    title: 'ファビコン生成',
    shortTitle: 'ファビコン',
    description: '1枚の画像から、全サイズのファビコン、Apple Touch アイコン、favicon.ico を作成します。',
    seoTitle: 'ファビコン生成:PNG・ICO・Apple Touch アイコン',
    seoDescription:
      '1枚の画像から、16〜256pxのファビコンPNG、複数サイズ入りのfavicon.ico、Apple Touch アイコンを生成します。',
    emptyTitle: '正方形のロゴまたはアイコンを選択',
    emptyDescription: '透過PNGが最適です。必要なセットをすべて作成します。',
  },
  'image-convert': {
    title: '画像フォーマット変換',
    shortTitle: '変換',
    description: 'HEIC・PNG・JPEG・WebP を JPG・PNG・WebP にまとめて変換します。',
    seoTitle: '画像を変換:HEIC→JPG、PNG→WebP など',
    seoDescription:
      'HEIC→JPG、PNG→WebP、WebP→PNG などに変換。最大10枚を元の画質のままいっぺんに処理し、メモリ上で処理して保存しません。',
    emptyTitle: '変換する画像をドロップ',
    emptyDescription: 'iPhoneのHEIC、PNG、JPEG、WebP。形式は後から選べます。',
  },
  'image-collage': {
    title: 'コラージュ作成',
    shortTitle: 'コラージュ',
    description: '写真をグリッドに並べ、余白・角丸・背景を設定できます。',
    seoTitle: '写真コラージュ作成:グリッド・余白・背景',
    seoDescription:
      'グリッドレイアウト、余白、角丸、背景色で写真を1枚の画像にまとめます。ブラウザ内で動作し、アップロードされません。',
    emptyTitle: 'コラージュに使う写真を選択',
    emptyDescription: '2〜12枚の写真を追加して、レイアウトを選びます。',
  },
  'image-gif': {
    title: 'GIF作成',
    shortTitle: 'GIF',
    description: '複数の画像を、好きなタイミングのアニメーションGIFにします。',
    seoTitle: 'GIF作成:画像からアニメーションGIFを作る',
    seoDescription:
      '複数の画像からアニメーションGIFを作成。フレームの並べ替え、速度とサイズの設定、ループに対応。ブラウザ内で動作し、アップロードされません。',
    emptyTitle: 'GIFのフレームを選択',
    emptyDescription: '再生したい順に、2〜40枚の画像を追加します。',
  },
  'image-passport': {
    title: '証明写真メーカー',
    shortTitle: '証明写真',
    description: 'パスポートや身分証の公式サイズに切り抜き、そのまま印刷できるシートを作成します。',
    seoTitle: '証明写真メーカー:サイズに切り抜き・印刷シート作成',
    seoDescription:
      '写真を米国・EU・英国・インドなどのパスポート・身分証サイズに300dpiで切り抜き、4×6またはA4の印刷用シートをダウンロード。ブラウザ内で動作します。',
    emptyTitle: '正面から撮影した写真を選択',
    emptyDescription: '無地の明るい背景で、顔をまっすぐ向けた写真を。次に国とサイズを選びます。',
  },
  'image-beautify': {
    title: 'スクリーンショット装飾',
    shortTitle: '装飾',
    description: 'スクリーンショットをグラデーション・余白・角丸・柔らかい影で飾ります。',
    seoTitle: 'スクリーンショット装飾:背景・影・フレーム',
    seoDescription:
      'スクリーンショットを見栄えよく:グラデーション背景、余白、角丸、影、ウィンドウバー(任意)を追加。ブラウザ内で動作します。',
    emptyTitle: 'スクリーンショットを選択',
    emptyDescription: '背景・影・角丸でフレームを付けます。',
  },
  'image-annotate': {
    title: '画像に注釈を追加',
    shortTitle: '注釈',
    description: 'スクリーンショットや写真に、矢印・枠・テキスト・番号付きステップを追加します。',
    seoTitle: 'スクリーンショットに注釈:矢印・枠・テキスト・ステップ',
    seoDescription:
      'スクリーンショットや写真に、矢印、四角形、ハイライト、テキスト、番号付きステップ、手描きで書き込み。ブラウザ内で動作し、アップロードされません。',
    emptyTitle: '書き込む画像を選択',
    emptyDescription: '矢印・枠・テキスト・番号付きステップを追加します。',
  },
  'pdf-merge': {
    title: 'PDFを結合',
    shortTitle: '結合',
    description: '複数のPDFを好きな順序で1つのファイルにまとめます。しおりも保持されます。',
    seoTitle: 'PDFファイルを結合:無料・プライベート・ブラウザ内で',
    seoDescription:
      'ドラッグ&ドロップで好きな順序にPDFを結合。しおりは保持され、ファイルごとに追加もできます。ファイルは端末の外に出ません。',
    emptyTitle: '結合するPDFを選択',
    emptyDescription: '2つ以上のファイルを追加し、ドラッグして好きな順序に並べます。',
  },
  'pdf-split': {
    title: 'PDFを分割',
    shortTitle: '分割',
    description: 'PDFを複数のファイルに分割。Nページごと、または好きな位置で区切れます。',
    seoTitle: 'PDFを分割:Nページごと・範囲指定',
    seoDescription:
      'PDFをNページごと、任意の範囲、またはページ間のクリックで分割。すべてブラウザ内で動作します。',
    emptyTitle: '分割するPDFを選択',
    emptyDescription: '各ページをプレビューして、必要な数のファイルに分割します。',
  },
  'pdf-extract': {
    title: 'ページを抽出',
    shortTitle: '抽出',
    description: '選んだページを新しいPDFとして保存、または不要なページを削除します。',
    seoTitle: 'PDFのページを抽出・削除',
    seoDescription:
      'クリック、または 1-3, 8, 10-z のような範囲入力で、残す・削除するページを選択。ファイルは端末の外に出ません。',
    emptyTitle: '抽出するPDFを選択',
    emptyDescription: 'ページをクリックするか、1-3, 8, 10-z のように範囲を入力します。',
  },
  'pdf-organize': {
    title: 'ページの回転・並べ替え',
    shortTitle: '整理',
    description: 'ページを回転し、ドラッグで順序を入れ替えます。ファイルは端末の外に出ません。',
    seoTitle: 'PDFのページを回転・並べ替え:無料・ブラウザ内で',
    seoDescription:
      'PDFの個別ページや全体を回転し、ドラッグでページを並べ替え。リンク・フォーム・しおりは保持されます。ファイルは端末の外に出ません。',
    emptyTitle: '整理するPDFを選択',
    emptyDescription: '各ページをプレビューして、回転したりドラッグで順序を変えたりします。',
  },
  'pdf-compress': {
    title: 'PDFを圧縮',
    shortTitle: '圧縮',
    description: 'テキストの鮮明さと検索性を保ったまま、PDFを軽くします。',
    seoTitle: 'PDFを圧縮:ファイルは小さく、文字は鮮明に',
    seoDescription:
      '品質レベルまたは目標サイズでPDFを縮小。テキストは鮮明で検索可能なまま。すべてブラウザ内で動作します。',
    emptyTitle: '圧縮するPDFを選択',
    emptyDescription: '画像を再エンコードしフォントを削減。テキストは鮮明で選択可能なままです。',
  },
  'pdf-from-images': {
    title: '画像をPDFに変換',
    shortTitle: '画像から',
    description: '写真やスキャンを1つのPDFにまとめ、ページサイズ・余白・順序を指定できます。',
    seoTitle: '画像をPDFに変換:JPG・PNG・WebPを1つのPDFに',
    seoDescription:
      'JPG・PNG・WebPなどの画像を1つのPDFに変換。ページの並べ替え、A4・レター・画像に合わせたサイズ、余白の設定が可能。ファイルは端末の外に出ません。',
    emptyTitle: 'PDFにする画像を選択',
    emptyDescription: '写真やスキャンを追加して、ページ順にドラッグで並べます。',
  },
  'pdf-to-images': {
    title: 'PDFを画像に変換',
    shortTitle: '画像へ',
    description: 'PDFのページを鮮明なPNGまたはJPG画像として保存。全ページでも選んだページだけでも。',
    seoTitle: 'PDFをJPG・PNGに変換:ページを画像として書き出し',
    seoDescription:
      'PDFのページを最大300dpiのPNGまたはJPGに変換。全ページまたは範囲をZIPで書き出し。すべてブラウザ内で動作します。',
    emptyTitle: '書き出すPDFを選択',
    emptyDescription: '各ページがダウンロードできる画像になります。',
  },
  'pdf-sign': {
    title: 'PDFに署名',
    shortTitle: '署名',
    description: '署名を手書き・入力・アップロードして、ページ上の好きな場所に配置します。',
    seoTitle: 'PDFにオンラインで署名:手書き・入力・アップロード',
    seoDescription:
      '署名を手書き、入力、またはアップロードしてPDFに署名し、ドラッグで位置とサイズを調整。文書は端末の外に出ません。',
    emptyTitle: '署名するPDFを選択',
    emptyDescription: '署名を作成して、ページに配置します。',
  },
  'pdf-annotate': {
    title: 'PDFへの入力・注釈',
    shortTitle: '注釈',
    description: 'フォームへの入力、チェックマーク、ハイライト、図形の描画をどんなPDFにも。',
    seoTitle: 'PDFへの入力・注釈:テキスト・チェック・ハイライト',
    seoDescription:
      'PDFにテキスト、チェックマーク、ハイライト、四角形、楕円、矢印、線を追加。入力欄のないフォームにも記入できます。すべてブラウザ内で動作します。',
    emptyTitle: '入力または注釈を付けるPDFを選択',
    emptyDescription: 'クリックでテキストやチェックを追加、ドラッグでハイライトや描画を行います。',
  },
  'pdf-redact': {
    title: 'PDFの墨消し',
    shortTitle: '墨消し',
    description: '黒い枠の下のテキストや画像を、隠すだけでなく完全に削除します。',
    seoTitle: 'PDFの墨消し:機密テキストを完全に削除',
    seoDescription:
      'PDFの名前・番号・画像の上に枠を描き、その下の内容を完全に削除。テキストは隠すだけでなくファイルから消去されます。ブラウザ内で動作します。',
    emptyTitle: '墨消しするPDFを選択',
    emptyDescription: '隠したい部分に枠を描きます。ファイルから完全に削除されます。',
  },
  'creator-carousel': {
    title: 'つながるカルーセル作成',
    shortTitle: 'カルーセル',
    description: '写真を横に並べる、またはパノラマを分割して、つながって見えるInstagramスライドにします。',
    seoTitle: 'つながるInstagramカルーセル作成:無料・ブラウザ内で',
    seoDescription:
      'つながるInstagramカルーセルを作成:パノラマを分割したり、写真を複数スライドにまたがって配置したりして、スワイプするとつながって見えます。1080pxのスライドを順番に書き出し。アップロードされません。',
    emptyTitle: 'カルーセルに使う写真をドロップ',
    emptyDescription: '複数の写真はスライドをまたいで横に並び、横長の写真1枚ならパノラマになります。',
  },
};
