import "./globals.css";
import AppShell from "@/components/AppShell";
import { UIProvider } from "@/components/ui/UIProvider";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <UIProvider>
          <AppShell>{children}</AppShell>
        </UIProvider>
      </body>
    </html>
  );
}