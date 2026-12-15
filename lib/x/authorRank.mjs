function asNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

export function rankAuthors(posts) {
  const authors = new Map();

  for (const post of posts ?? []) {
    if (post?.kind && post.kind !== 'post') continue;

    const rawUsername = post?.author_username;
    if (typeof rawUsername !== 'string' || !rawUsername.trim()) continue;

    const key = rawUsername.toLowerCase();
    const current = authors.get(key) ?? {
      username: rawUsername,
      name: null,
      avatar: null,
      postCount: 0,
      hotSum: 0,
      likeSum: 0,
    };

    current.postCount += 1;
    current.hotSum += asNumber(post?.hot_score);
    current.likeSum += asNumber(post?.like_count);

    // 呼叫端依新到舊傳入時，第一筆有內容的名字與頭像就是較新的那則。
    if (!current.name) {
      const name = post?.author_name;
      if (typeof name === 'string' && name.trim()) current.name = name.trim();
    }
    if (!current.avatar) {
      const avatar = post?.author_avatar_url;
      if (typeof avatar === 'string' && avatar.trim()) current.avatar = avatar.trim();
    }

    authors.set(key, current);
  }

  return [...authors.values()].sort(
    (left, right) => right.hotSum - left.hotSum || right.postCount - left.postCount,
  );
}
