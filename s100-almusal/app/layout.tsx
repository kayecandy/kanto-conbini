import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'Sinag S100 | Mainit na Almusal & Sari-Sari — Sunshine 100 Pioneer St.',
  description:
    'Tapsilog, longsilog, mainit na pandesal, champorado, kapeng barako, at sari-sari essentials — FREE door-to-door condo unit delivery inside Sunshine 100 City Plaza, Pioneer St., Mandaluyong. COD, GCash & Bank Transfer accepted.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased selection:bg-amber-200 selection:text-amber-950">
        {children}
      </body>
    </html>
  );
}
