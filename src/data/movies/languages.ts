import turkishNames from './catalog/language-labels.json';
import type { TicketLanguage } from '../../shared/ui/movie-ticket/language';

const TURKISH: Readonly<Record<string, string>> = turkishNames;

/** A film language (stored by its English name) in the player's interface language. */
export function languageName(english: string, language: TicketLanguage): string {
  return language === 'tr' ? TURKISH[english] ?? english : english;
}
