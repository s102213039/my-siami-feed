let speechToken = 0;

export function claimSpeech(): number {
  speechToken += 1;
  return speechToken;
}

export function isCurrentSpeech(token: number): boolean {
  return token === speechToken;
}
