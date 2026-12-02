import './globals.css'

export const metadata = {
  title: 'Chatfield Dashboard',
  description: 'Chatfield AI Kunden-Dashboard',
}

export default function RootLayout({ children }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  )
}
