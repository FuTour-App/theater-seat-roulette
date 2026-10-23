import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Theatre Seat Roulette',
  description: 'Velvet Fortune — Grand Lottery Seat Draw',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body style={{ background: '#050508', margin: 0 }}>
        {children}
      </body>
    </html>
  )
}
