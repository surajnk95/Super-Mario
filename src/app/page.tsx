'use client';

import dynamic from 'next/dynamic';

const MarioGame = dynamic(() => import('@/components/mario/MarioGame'), { ssr: false });

export default function Home() {
  return (
    <main className="min-h-screen w-full bg-gradient-to-b from-sky-700 via-sky-500 to-amber-200 flex flex-col items-center justify-start py-2 px-2">
      <MarioGame />
      <footer className="mt-2 text-center text-xs text-white/80 font-mono">
        Built with Next.js + Canvas · A fan-made tribute platformer
      </footer>
    </main>
  );
}
