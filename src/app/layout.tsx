import type { Metadata, Viewport } from 'next'
import { Inter, Playfair_Display } from 'next/font/google'
import { GoogleAnalytics } from '@next/third-parties/google'
import dynamic from 'next/dynamic'
import Script from 'next/script'
import './globals.css'
import { AuthProvider } from '@/context/AuthContext'
import {SavedProvider} from "@/components/SavedPlaces"
import { CartProvider } from '@/context/CartContext'
import PwaRegistrar from '@/components/pwa/PwaRegistrar'

const AIChatWidget = dynamic(() => import('@/components/ai/AIChatWidget'), {
  ssr: false,
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
})

export const viewport: Viewport = {
  themeColor: '#2D6A4F',
  width: 'device-width',
  initialScale: 1,
}

export const metadata: Metadata = {
  manifest: '/travel.webmanifest',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://visitkokan.in'),
  title: {
    default: 'Visit Kokan — Discover the Konkan Coast',
    template: '%s | Visit Kokan',
  },
  description:
    'Explore the pristine beaches, lush forests, and rich culture of the Konkan coast. Book treks, homestays, and local experiences.',
  keywords: ['Kokan', 'Konkan', 'Maharashtra tourism', 'Konkan travel', 'beaches', 'treks'],
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/icon-192.png',
  },
  appleWebApp: {
    capable: true,
    title: 'Visit Kokan',
    statusBarStyle: 'default',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://visitkokan.in',
    siteName: 'Visit Kokan',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID

  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body>
        <AuthProvider>
          <CartProvider>
            <SavedProvider>
              {children}
              <AIChatWidget />
              <PwaRegistrar />
            </SavedProvider>
          </CartProvider>
        </AuthProvider>
        {gaMeasurementId && <GoogleAnalytics gaId={gaMeasurementId} />}
        <Script
          id="vk-sw-register"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){navigator.serviceWorker.register('/travel-sw.js').catch(function(){});}`,
          }}
        />
      </body>
    </html>
  )
}
