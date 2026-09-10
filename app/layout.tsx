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
  title: 'Jelly Dice — Physics Prototype',
  description:
    'A tactile WebGL jelly die powered by React Three Fiber and Rapier physics.',
  icons: { icon: '/favicon.svg' },
  openGraph: {
    title: 'Jelly Dice — Physics Prototype',
    description:
      'A tactile WebGL jelly die powered by React Three Fiber and Rapier physics.',
    images: [{ url: '/og.png', width: 1680, height: 941, alt: 'Jelly Dice' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Jelly Dice — Physics Prototype',
    description:
      'A tactile WebGL jelly die powered by React Three Fiber and Rapier physics.',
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
