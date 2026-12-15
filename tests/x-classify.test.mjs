import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POST_CATEGORIES, classifyPost } from '../lib/x/classify.mjs';

test('exports ids with traditional chinese labels', () => {
  assert.deepEqual(POST_CATEGORIES, [
    { id: 'zh-community', label: '中文圈' },
    { id: 'model-release', label: '模型發佈' },
    { id: 'dev-tools', label: '開發工具' },
    { id: 'research', label: '研究' },
    { id: 'industry', label: '產業新聞' },
    { id: 'other', label: '其他' },
  ]);
});

test('classifies one post for each category', () => {
  assert.deepEqual(classifyPost({ text: '繁體中文社群近況' }), { id: 'zh-community', label: '中文圈' });
  assert.deepEqual(classifyPost({ text: 'Qwen2 GGUF weights' }), { id: 'model-release', label: '模型發佈' });
  assert.deepEqual(classifyPost({ text: 'Cursor SDK 與 GitHub' }), { id: 'dev-tools', label: '開發工具' });
  assert.deepEqual(classifyPost({ text: '這篇論文的 arxiv benchmark' }), { id: 'research', label: '研究' });
  assert.deepEqual(classifyPost({ text: '公司完成 funding 並談收購' }), { id: 'industry', label: '產業新聞' });
});

test('chinese community outranks model keywords', () => {
  assert.deepEqual(classifyPost({ text: '台灣模型權重發佈' }), { id: 'zh-community', label: '中文圈' });
  assert.deepEqual(classifyPost({ text: 'Llama SDK 開發工具' }), { id: 'model-release', label: '模型發佈' });
});

test('empty text is other', () => {
  assert.deepEqual(classifyPost({ text: '' }), { id: 'other', label: '其他' });
  assert.deepEqual(classifyPost({ text: '   ' }), { id: 'other', label: '其他' });
  assert.deepEqual(classifyPost({}), { id: 'other', label: '其他' });
});

test('english keywords are case-insensitive words, including author name', () => {
  assert.deepEqual(classifyPost({ text: 'hello', author_name: 'Taiwan' }), { id: 'zh-community', label: '中文圈' });
  assert.deepEqual(classifyPost({ text: 'use the API' }), { id: 'dev-tools', label: '開發工具' });
  assert.deepEqual(classifyPost({ text: 'tapir cyclical' }), { id: 'other', label: '其他' });
});
