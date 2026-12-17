import { describe, expect, it } from 'vitest';
import {
  extractSourceLabel,
  isDuplicateText,
  resolveCardBodies,
  stripPlaceholder,
} from '@/lib/posts/dedupeText';

describe('dedupeText', () => {
  it('strips placeholder text cleanly', () => {
    expect(stripPlaceholder('台積電法說重點 （完整內容請點擊來源閱讀）')).toBe('台積電法說重點');
    expect(stripPlaceholder('（完整內容請點擊來源閱讀）')).toBe('');
  });

  it('hides duplicate summary/detail/content that repeat the title or only contain placeholder text', () => {
    const resolved = resolveCardBodies({
      title: '台積電法說會報喜 資本支出上調 - 經濟日報',
      summary: '台積電法說會報喜，資本支出上調',
      detail: '台積電法說會報喜 資本支出上調 （完整內容請點擊來源閱讀）',
      content: '（完整內容請點擊來源閱讀）',
    });

    expect(resolved.summary).toBe('');
    expect(resolved.detail).toBe('');
    expect(resolved.insight).toBe('');
  });

  it('keeps substantive summary, detail, and AI insight when they add distinct information', () => {
    const resolved = resolveCardBodies({
      title: '台積電法說重點',
      summary: '權值股摘要',
      detail: '法說會提到資本支出。',
      content: 'AI 整理內容',
    });

    expect(resolved.summary).toBe('權值股摘要');
    expect(resolved.detail).toBe('法說會提到資本支出。');
    expect(resolved.insight).toBe('AI 整理內容');
  });

  it('hides detail when it only repeats summary plus placeholder', () => {
    const resolved = resolveCardBodies({
      title: '台積電法說重點',
      summary: '台積電宣布今年資本支出上看 380 億美元，先進製程產能滿載。',
      detail: '台積電宣布今年資本支出上看 380 億美元，先進製程產能滿載。 （完整內容請點擊來源閱讀）',
      content: '台積電宣布今年資本支出上看 380 億美元，先進製程產能滿載。 （完整內容請點擊來源閱讀）',
    });

    expect(resolved.summary).toContain('380 億美元');
    expect(resolved.detail).toBe('');
    expect(resolved.insight).toBe('');
  });

  it('recognizes high-overlap duplicates with punctuation differences', () => {
    expect(
      isDuplicateText('台積電法說會！資本支出上調至新高', ['台積電法說會 資本支出上調至新高']),
    ).toBe(true);
    expect(
      isDuplicateText('外資連三日買超權值股，帶動指數收紅。', ['台積電法說會重點']),
    ).toBe(false);
  });

  it('maps common Taiwan financial news domains to clean source names', () => {
    expect(extractSourceLabel('https://news.cnyes.com/news/id/123')).toBe('鉅亨網');
    expect(extractSourceLabel('https://money.udn.com/money/story/123')).toBe('經濟日報');
    expect(extractSourceLabel('https://example.com/post')).toBe('example.com');
    expect(extractSourceLabel(undefined)).toBeNull();
  });
});
