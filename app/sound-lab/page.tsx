import type { Metadata } from 'next';
import SoundLab from '@/components/audio/SoundLab';

export const metadata: Metadata = {
  title: '聲音實驗室 | Siami Feed',
  description: '用 Web Audio API 試聽 Siami Feed 的合成音效，並把金融走勢轉成聲音。',
};

export default function SoundLabPage() {
  return <SoundLab />;
}
