"use client";

import { useState } from 'react';

interface CommentFormProps {
  postId: string;
  onSubmit: (input: { authorName: string; body: string }) => Promise<void>;
}

export default function CommentForm({ postId, onSubmit }: CommentFormProps) {
  const [authorName, setAuthorName] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const handleSubmit = async () => {
    if (body.trim().length < 2) {
      setError('請輸入至少 2 個字的留言。');
      return;
    }

    setSubmitting(true);
    setError(undefined);

    try {
      await onSubmit({ authorName, body });
      setBody('');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : '留言送出失敗');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <p className="mb-3 text-xs font-semibold text-zinc-400">
        留言給 Siami AI，讓它根據這篇文章補充更細的脈絡。
      </p>
      <div className="grid gap-3">
        <label className="sr-only" htmlFor={`comment-author-${postId}`}>
          你的名稱
        </label>
        <input
          id={`comment-author-${postId}`}
          value={authorName}
          onChange={(event) => setAuthorName(event.target.value)}
          placeholder="你的名稱（可留空匿名）"
          autoComplete="nickname"
          className="rounded-xl border border-[#332721] bg-[#0d0a09] px-4 py-2 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-[#ff7447] focus:ring-2 focus:ring-[#ff7447]/20"
        />
        <label className="sr-only" htmlFor={`comment-body-${postId}`}>
          留言內容
        </label>
        <textarea
          id={`comment-body-${postId}`}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="例如：這件事後續可能影響什麼？有沒有更多背景？"
          rows={3}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `comment-error-${postId}` : undefined}
          className="rounded-xl border border-[#332721] bg-[#0d0a09] px-4 py-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-[#ff7447] focus:ring-2 focus:ring-[#ff7447]/20"
        />
        {error && (
          <p id={`comment-error-${postId}`} role="alert" className="text-xs text-red-400">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={submitting}
          aria-busy={submitting}
          className="w-fit rounded-full bg-[#ff7447] px-4 py-2 text-sm font-semibold text-[#1a100c] transition hover:bg-[#ff8b63] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'AI 回覆生成中...' : '送出留言並取得 AI 回覆'}
        </button>
      </div>
    </div>
  );
}
