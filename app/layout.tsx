import { Baloo_2, Nunito } from 'next/font/google'
import type { Metadata, Viewport } from 'next'
import './globals.css'

const baloo = Baloo_2({ subsets: ['latin'], variable: '--font-baloo-2', weight: ['600', '800'] })
const nunito = Nunito({ subsets: ['latin'], variable: '--font-nunito-family', weight: ['600', '700', '800', '900'] })

export const metadata: Metadata = {
  title: 'Spill – Free Question Card Game for Couples, Friends & Strangers',
  description: 'Swipe-style question cards for date nights, game nights and new friends. No sign-up. No downloads. Free.',
  applicationName: 'Spill',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#1b1030',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`bg-background ${baloo.variable} ${nunito.variable}`}>
      <body className="antialiased font-sans">{children}</body>
    </html>
  )
}
