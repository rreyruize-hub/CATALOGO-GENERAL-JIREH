import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Catálogo Inteligente de Productos - Soluciones Premium",
  description: "Explora nuestro catálogo inteligente de productos de ferretería, construcción, electricidad y herramientas, impulsado por Inteligencia Artificial y Visión Artificial.",
  metadataBase: new URL("https://catalogo-inteligente.example.com"),
  openGraph: {
    title: "Catálogo Inteligente de Productos - Soluciones Premium",
    description: "Explora nuestro catálogo inteligente de productos de ferretería, construcción, electricidad y herramientas, impulsado por Inteligencia Artificial y Visión Artificial.",
    type: "website",
    locale: "es_MX",
    siteName: "Catálogo Inteligente",
  },
  twitter: {
    card: "summary_large_image",
    title: "Catálogo Inteligente de Productos - Soluciones Premium",
    description: "Explora nuestro catálogo inteligente de productos de ferretería, construcción, electricidad y herramientas, impulsado por Inteligencia Artificial y Visión Artificial.",
  },
  robots: {
    index: true,
    follow: true,
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="scroll-smooth">
      <body className="min-h-screen bg-brand-bg text-white selection:bg-brand-yellow selection:text-brand-bg">
        {children}
      </body>
    </html>
  );
}
