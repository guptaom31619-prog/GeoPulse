import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GeoPulse | Global Geopolitical Intelligence',
  description:
    'Real-time global geopolitical intelligence platform. Monitor world events, regional tensions, and emerging crises with interactive 3D visualization.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-[#030712] text-gray-100 min-h-screen antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
