export const metadata = {
  title: "Admin - Sales WhatsApp Bot",
  description: "Panel admin"
};

import "./globals.css";

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
