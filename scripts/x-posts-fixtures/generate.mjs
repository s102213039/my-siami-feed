import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

function user(id, username, name) {
  return {
    id,
    username,
    name,
    profile_image_url: `https://example.com/${username}.png`,
  };
}

function tweet(partial) {
  return {
    created_at: '2026-12-15T08:00:00.000Z',
    public_metrics: {
      like_count: 2,
      retweet_count: 1,
      reply_count: 0,
      quote_count: 0,
      impression_count: 20,
    },
    ...partial,
  };
}

export function latestFixture() {
  return {
    data: [
      tweet({
        id: '100',
        author_id: 'u1',
        conversation_id: '100',
        text: '開源模型 #Qwen4 可以在本機跑 @ada https://example.com/qwen.png',
      }),
      tweet({
        id: '101',
        author_id: 'u2',
        conversation_id: '101',
        text: '另一則 #Qwen4 討論，提到語音辨識',
      }),
    ],
    includes: {
      users: [user('u1', 'ada', 'Ada'), user('u2', 'bob', 'Bob')],
    },
  };
}

export function replyFixture() {
  return {
    data: [
      tweet({
        id: '200',
        author_id: 'u1',
        conversation_id: '200',
        text: '主貼文 #MIRAGE',
      }),
      tweet({
        id: '201',
        author_id: 'u2',
        conversation_id: '200',
        in_reply_to_user_id: 'u1',
        referenced_tweets: [{ type: 'replied_to', id: '200' }],
        text: '這是回覆',
      }),
    ],
    includes: {
      users: [user('u1', 'ada', 'Ada'), user('u2', 'bob', 'Bob')],
    },
  };
}

export function noteTweetFixture() {
  return {
    data: [
      tweet({
        id: '300',
        author_id: 'u1',
        conversation_id: '300',
        text: '短文',
        note_tweet: { text: '這是較長的 note 內文，應該覆蓋短文。' },
      }),
    ],
    includes: { users: [user('u1', 'ada', 'Ada')] },
  };
}

export function duplicateFixture() {
  return [
    tweet({ id: '400', author_id: 'u1', conversation_id: '400', text: '舊內容' }),
    tweet({ id: '400', author_id: 'u1', conversation_id: '400', text: '新內容' }),
  ];
}

export function bulkFixture(count = 101) {
  const data = [];
  for (let index = 0; index < count; index += 1) {
    data.push(tweet({
      id: String(1000 + index),
      author_id: 'u1',
      conversation_id: String(1000 + index),
      text: `批次貼文 ${index} #bulk`,
    }));
  }
  return { data, includes: { users: [user('u1', 'ada', 'Ada')] } };
}

const fixtures = {
  'latest.json': latestFixture,
  'replies.json': replyFixture,
  'note-tweet.json': noteTweetFixture,
  'duplicates.json': duplicateFixture,
};

const invokedDirectly = process.argv[1] && process.argv[1].endsWith('generate.mjs');
if (invokedDirectly) {
  const directory = dirname(fileURLToPath(import.meta.url));
  for (const [name, build] of Object.entries(fixtures)) {
    writeFileSync(resolve(directory, name), `${JSON.stringify(build(), null, 2)}\n`);
  }
}
