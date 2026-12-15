import type { Metadata } from 'next';
import SoundLab from '@/components/audio/SoundLab';

export const metadata: Metadata = {
  title: '聲音實驗室 | Siami Feed',
  description: '用 Web Audio API 試聽合成音效、生成音樂，並匯出合成器設定。',
};

export default function SoundLabPage() {
  return <SoundLab />;
}
