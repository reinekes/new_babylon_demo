export const GAME_LANGUAGE_KEY = 'new-babylon-language';
export const DEFAULT_GAME_LANGUAGE = 'en';

export function readGameLanguage(storage) {
 try {
  const language = storage()?.getItem(GAME_LANGUAGE_KEY);
  if (language === 'ru' || language === 'en') return language;
 } catch {}
 return DEFAULT_GAME_LANGUAGE;
}

export function storeGameLanguage(storage, language) {
 if (language !== 'ru' && language !== 'en') return false;
 try {
  storage().setItem(GAME_LANGUAGE_KEY, language);
  return true;
 } catch {
  return false;
 }
}
