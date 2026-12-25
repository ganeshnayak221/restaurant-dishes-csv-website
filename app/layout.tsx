import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, Inter } from 'next/font/google'
import type { ReactNode } from 'react'
import { CartDrawer } from '@/components/cart-drawer'
import { MobileNav } from '@/components/mobile-nav'
import { PreferencesDialog } from '@/components/preferences-dialog'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { StoreProvider } from '@/components/store-provider'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage', display: 'swap' })

export const metadata: Metadata = {
  title: {
    default: 'Twiggy Genie — Tell us what you are craving',
    template: '%s · Twiggy Genie',
  },
  description:
    'Twiggy Genie is an AI food concierge for 120 kitchens across six Indian cities. Describe your craving and Genie filters 3,000 dishes by diet, allergens, budget and delivery time.',
  applicationName: 'Twiggy Genie',
  keywords: ['food delivery', 'AI ordering', 'restaurants', 'India', 'diet', 'allergens'],
  icons: {
    icon: '/icon.svg',
    apple: '/apple-icon.png',
  },
  openGraph: {
    title: 'Twiggy Genie — Tell us what you are craving',
    description:
      'A food concierge that reads the menu against your diet, allergies, budget and delivery time. 120 kitchens, 3,000 dishes, 6 cities.',
    type: 'website',
  },
}

export const viewport: Viewport = {
  themeColor: '#0e0b09',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${bricolage.variable} bg-background`}>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <StoreProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
          >
            Skip to content
          </a>
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <MobileNav />
          <CartDrawer />
          <PreferencesDialog />
        </StoreProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
