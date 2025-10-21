import type { Metadata } from 'next'
// Font disabled due to network restrictions - use system fonts
// import { Inter } from 'next/font/google'
import Providers from './providers'
import './globals.css'

// const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'CompTeq CRM',
  description: 'CRM conforme CASL et Loi 25',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr">
      <body className="font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
