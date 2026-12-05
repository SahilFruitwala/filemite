import { DEFAULT_LOCALE, type Locale } from '../config';
import { de } from './de';
import { en, type Ui } from './en';
import { es } from './es';
import { fr } from './fr';
import { ja } from './ja';
import { zh } from './zh';

const UI: Record<Locale, Ui> = { en, es, de, fr, ja, zh };

export function getUi(locale: Locale): Ui {
  return UI[locale] ?? UI[DEFAULT_LOCALE];
}

export type { Ui };
