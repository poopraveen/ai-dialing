import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'DialAI — Multi-Tenant AI Voice Platform',
  description: 'Enterprise AI dialing platform for modern businesses',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-surface text-white antialiased">
        {children}
      </body>
    </html>
  )
}
