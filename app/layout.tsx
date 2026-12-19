import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/app-shell';
import './globals.css';

export const metadata: Metadata = {
  title: 'SplitUp — Story-Based Money-Choice Simulator',
  description:
    'Break down money choices. Build better habits. An interactive, fictional financial-literacy simulator (FIN02) with transparent assumptions and zero real money.',
  openGraph: {
    title: 'SplitUp — Story-Based Money-Choice Simulator',
    description:
      'Break down money choices. Build better habits. Explore fictional money scenarios safely with transparent assumptions.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SplitUp — Story-Based Money-Choice Simulator',
    description:
      'Break down money choices. Build better habits. Explore fictional money scenarios safely with transparent assumptions.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
