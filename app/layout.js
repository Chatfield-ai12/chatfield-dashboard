export const metadata = {
  title: 'Chatfield Dashboard',
  description: 'Chatfield AI Kunden-Dashboard',
}

export default function RootLayout({ children }) {
  return (
    <html lang="de">
      <body style={{ margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', background: '#0f1117', color: '#fff' }}>
        {children}
      </body>
    </html>
  )
}
