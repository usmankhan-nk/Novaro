import type { Metadata, Viewport } from 'next';
import './globals.css';
import { CartProvider } from '@/context/CartContext';
import { AuthProvider } from '@/context/AuthContext';
import CartDrawer from '@/components/cart/CartDrawer';
import StoreSyncProvider from '@/components/system/StoreSyncProvider';
import { SITE_URL } from '@/lib/site-url';

const ogImage =
  'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=1200&q=80';

export const metadata: Metadata = {
  title: 'NOVARO | Step Into Your Identity — Premium Pakistani Footwear',
  description:
    'Engineered for distinction. Discover NOVARO luxury sneakers, handcrafted wholecut dress shoes, and bespoke boots. Designed and crafted in Pakistan.',
  keywords: [
    'NOVARO',
    'footwear',
    'luxury sneakers',
    'Pakistani footwear brand',
    'leather shoes',
    'handcrafted loafers',
    'boots',
  ],
  authors: [{ name: 'NOVARO Footwear' }],
  applicationName: 'NOVARO',
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  openGraph: {
    title: 'NOVARO | Step Into Your Identity',
    description: 'Bespoke luxury footwear engineered for dynamic street elegance and executive distinction.',
    url: SITE_URL,
    siteName: 'NOVARO',
    images: [
      {
        url: ogImage,
        width: 1200,
        height: 630,
        alt: 'NOVARO Premium Footwear',
      },
    ],
    locale: 'en_PK',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NOVARO | Step Into Your Identity',
    description: 'Bespoke luxury footwear engineered for dynamic street elegance and executive distinction.',
    images: [ogImage],
  },
};

export const viewport: Viewport = {
  themeColor: '#080808',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-novaro-black text-novaro-white antialiased selection:bg-novaro-silver selection:text-novaro-black min-h-screen flex flex-col">
        <AuthProvider>
          <StoreSyncProvider />
          <CartProvider>
            {children}
            <CartDrawer />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
