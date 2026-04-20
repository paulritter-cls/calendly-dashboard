export const metadata = {
  title: 'Calendly Dashboard',
  description: 'View your scheduled Calendly meetings',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#fafafa' }}>{children}</body>
    </html>
  )
}
