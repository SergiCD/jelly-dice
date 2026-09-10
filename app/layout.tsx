import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'jelly. — Chance has texture.',
  description:
    'Seven materials. Six dice. An interactive experiment in matter and chance.',
  icons: { icon: '/favicon.svg' },
  openGraph: {
    title: 'jelly. — Chance has texture.',
    description:
      'Seven materials. Six dice. An interactive experiment in matter and chance.',
    images: [{ url: '/og.png', width: 1680, height: 941, alt: 'Jelly Dice' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'jelly. — Chance has texture.',
    description:
      'Seven materials. Six dice. An interactive experiment in matter and chance.',
    images: ['/og.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
