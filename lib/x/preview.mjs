const URL_PATTERN = /https?:\/\/[^\s<>"']+/g;
const IMAGE_PATTERN = /\.(png|jpe?g|gif|webp)(?:$|[?#])/i;

function cleanUrl(value) {
  const trimmed = String(value).replace(/[),.，。！？、]+$/u, '');
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function linkPreviews(post) {
  URL_PATTERN.lastIndex = 0;
  const found = [];
  for (const match of String(post?.text ?? '').matchAll(URL_PATTERN)) {
    const url = cleanUrl(match[0]);
    if (url && !found.includes(url)) found.push(url);
  }

  const image = found.find((url) => IMAGE_PATTERN.test(url)) ?? null;
  const status = cleanUrl(post?.url ?? '');
  const links = found.filter((url) => url !== image);
  if (status && status !== image && !links.includes(status)) links.unshift(status);

  return { image, links };
}
