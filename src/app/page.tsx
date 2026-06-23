'use client';

import dynamic from 'next/dynamic';

const MarioGame = dynamic(() => import('@/components/mario/MarioGame'), { ssr: false });

export default function Home() {
  return (
    <main className="min-h-screen w-full bg-gradient-to-b from-gray-950 via-red-950 to-gray-900 flex flex-col items-center justify-start py-2 px-2">
      <MarioGame />
      <footer className="mt-2 text-center text-xs text-red-100/80 font-mono">
        Nightfall adult arcade edition · stylized non-graphic combat
      </footer>
    </main>
  );
}
