import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ROUTE TO CHAOS // THE LOGISTIC MAP',
  description: 'An interactive logistic-map visualizer: one equation, a slider for r, and the bifurcation diagram where periodic order collapses into chaos.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;900&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className="paper-bg text-swiss-black select-none antialiased">
        {children}
      </body>
    </html>
  );
}
