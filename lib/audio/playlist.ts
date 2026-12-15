import { articleSpeechText } from './speech.ts';

export interface ReadableArticle {
  id: string;
  title: string;
  summary: string;
}

export interface NarrationCue {
  id: string;
  text: string;
}

export function narrationQueue(articles: readonly ReadableArticle[]): NarrationCue[] {
  return articles.flatMap((article) => {
    const text = articleSpeechText(article.title, article.summary);
    return text ? [{ id: article.id, text }] : [];
  });
}

export function narrationIndexAfter(index: number, length: number): number | null {
  if (length <= 0) return null;
  const next = index + 1;
  return next < length ? next : null;
}

/** Ambient bed level. Speech ducks it without turning the preference off. */
export function ambientBusGain(active: boolean, ducked: boolean): number {
  if (!active) return 0;
  return ducked ? 0.004 : 0.02;
}
