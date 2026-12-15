const BORDERS: Record<string, string> = {
  '#ff7447': 'border-[#ff7447]',
  '#88c0d0': 'border-[#88c0d0]',
  '#94a3b8': 'border-[#94a3b8]',
};

export function categoryBorderClass(color: string) {
  return BORDERS[color.trim().toLowerCase()] ?? 'border-[#94a3b8]';
}
