import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bulkFixture, duplicateFixture, noteTweetFixture, replyFixture } from '../scripts/x-posts-fixtures/generate.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const script = resolve(root, 'scripts/ingest-x-posts.mjs');

function listen(server) {
  return new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolveListen(typeof address === 'object' && address ? address.port : 0);
    });
  });
}

function writeFixture(payload) {
  const directory = mkdtempSync(resolve(tmpdir(), 'x-posts-'));
  const file = resolve(directory, 'batch.json');
  writeFileSync(file, JSON.stringify(payload));
  return file;
}

function runIngest(port, file, topic = 'ai-latest') {
  return new Promise((resolveRun) => {
    const child = spawn(process.execPath, [script, '--topic', topic, '--file', file], {
      cwd: root,
      env: {
        ...process.env,
        SUPABASE_URL: `http://127.0.0.1:${port}`,
        SUPABASE_SERVICE_ROLE_KEY: 'mock-key',
      },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('close', (status) => resolveRun({ status, stdout, stderr }));
  });
}

test('ingest upserts fixtures through a mock Supabase REST server', async () => {
  const received = [];
  const server = createServer((request, response) => {
    if (request.method !== 'POST' || request.url !== '/rest/v1/x_posts') {
      response.writeHead(404);
      response.end();
      return;
    }
    const chunks = [];
    request.on('data', (chunk) => chunks.push(chunk));
    request.on('end', () => {
      received.push({
        prefer: request.headers.prefer,
        authorization: request.headers.authorization,
        apikey: request.headers.apikey,
        body: JSON.parse(Buffer.concat(chunks).toString('utf8')),
      });
      response.writeHead(201, { 'content-type': 'application/json' });
      response.end('[]');
    });
  });

  const port = await listen(server);
  try {
    const note = await runIngest(port, writeFixture(noteTweetFixture()));
    assert.equal(note.status, 0, note.stderr);
    assert.equal(received[0].prefer, 'resolution=merge-duplicates');
    assert.equal(received[0].authorization, 'Bearer mock-key');
    assert.equal(received[0].apikey, 'mock-key');
    assert.equal(received[0].body[0].text, '這是較長的 note 內文，應該覆蓋短文。');
    assert.equal(received[0].body[0].kind, 'post');
    assert.equal(received[0].body[0].topic, 'ai-latest');

    const replies = await runIngest(port, writeFixture(replyFixture()), 'ai-trending');
    assert.equal(replies.status, 0, replies.stderr);
    const reply = received[1].body.find((row) => row.id === '201');
    assert.equal(reply.kind, 'reply');
    assert.equal(reply.parent_id, '200');
    assert.equal(reply.topic, 'ai-trending');

    const duplicate = await runIngest(port, writeFixture(duplicateFixture()));
    assert.equal(duplicate.status, 0, duplicate.stderr);
    assert.equal(received[2].body.length, 1);
    assert.equal(received[2].body[0].text, '新內容');

    const bulk = await runIngest(port, writeFixture(bulkFixture(101)));
    assert.equal(bulk.status, 0, bulk.stderr);
    assert.match(bulk.stdout, /upserted=101/);
    assert.equal(received[3].body.length, 100);
    assert.equal(received[4].body.length, 1);
  } finally {
    await new Promise((resolveClose) => server.close(resolveClose));
  }
});

test('ingest fails when the mock server rejects the upsert', async () => {
  const server = createServer((request, response) => {
    response.writeHead(500, { 'content-type': 'application/json' });
    response.end('{"message":"boom"}');
    request.resume();
  });
  const port = await listen(server);
  try {
    const result = await runIngest(port, writeFixture(noteTweetFixture()));
    assert.equal(result.status, 1);
    assert.match(result.stderr, /500/);
  } finally {
    await new Promise((resolveClose) => server.close(resolveClose));
  }
});
