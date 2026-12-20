import type { Metadata } from 'next'
import { Inter, Playfair_Display } from 'next/font/google'
import { GoogleAnalytics } from '@next/third-parties/google'
import dynamic from 'next/dynamic'
import './globals.css'
import { AuthProvider } from '@/context/AuthContext'
import {SavedProvider} from "@/components/SavedPlaces"
import { CartProvider } from '@/context/CartContext'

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
            <SavedProvider>{children}<AIChatWidget /></SavedProvider>
          </CartProvider>
        </AuthProvider>
        {gaMeasurementId && <GoogleAnalytics gaId={gaMeasurementId} />}
       
      </body>
    </html>
  )
}
