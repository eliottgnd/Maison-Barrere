import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import MenuProvider from "@/components/menu/MenuProvider";
import Menu from "@/components/menu/Menu";
import Verre from "@/components/verre/Verre";

export const metadata: Metadata = {
  title: {
    default: "Maison Barrere · Tableware & Furniture",
    template: "%s · Maison Barrere",
  },
  description:
    "Verre, vaisselle sur mesure et mobilier en bois, pensés entre Marseille et Barcelone par Juliette Barrère.",
};

export const viewport: Viewport = {
  themeColor: "#fffef6",
};

/* Pose la classe `js` avant le premier rendu : les éléments qui entrent en
   scène peuvent alors être masqués sans flash, et rester visibles pour qui
   navigue sans JavaScript. */
const AMORCE = `document.documentElement.classList.add("js");`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // suppressHydrationWarning : l'amorce modifie <html> avant l'hydratation.
  return (
    <html lang="fr" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: AMORCE }} />
        <Verre />
        <MenuProvider>
          {children}
          <Menu />
        </MenuProvider>
      </body>
    </html>
  );
}
