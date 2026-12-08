import type { Metadata } from "next";
import { Albert_Sans, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Pages publiques (landing, connexion, inscription, 404 — `.eg`, app/landing.css) :
// Albert Sans porte la voix ; l'interface garde Geist. Voir DESIGN.md.
const albert = Albert_Sans({
  variable: "--font-albert",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Esneo",
  description:
    "Esneo lit les CV, décortique les fiches de poste ou de mission et prépare les positionnements des ESN et des cabinets. L’IA propose, vous validez.",
  icons: {
    icon: "/esneo-icon.svg",
  },
};

// Layout racine : document, polices, styles. Les fournisseurs (Clerk, React
// Query, thème…) sont posés par les groupes : `(site)` statique, `(app)` avec la
// session lue côté serveur et la coque de l'app. Voir components/root-providers.tsx.
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${albert.variable} bg-shell antialiased`}
      >
        {children}
        <Analytics />
      </body>
    </html>
  );
}
