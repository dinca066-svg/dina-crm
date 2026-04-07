export const metadata = {
  title: 'DINA EZER — CRM',
  description: 'Interior Design Bureau CRM',
}

export default function RootLayout({ children }) {
  return (
    <html lang="ru">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  )
}
