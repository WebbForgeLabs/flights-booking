import { headers } from 'next/headers';
import './globals.css';

export const metadata = {
  title: 'Flights Zephyr',
  description: 'Busca e reserva de passagens (demo)',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const nonce = h.get('x-nonce') ?? undefined;
  return (
    <html lang="pt-BR">
      <body data-nonce={nonce}>
        <header className="shell" style={{ paddingBottom: 0 }}>
          <p style={{ margin: 0, fontWeight: 700, letterSpacing: '0.04em' }}>FLIGHTS ZEPHYR</p>
        </header>
        <main className="shell">{children}</main>
      </body>
    </html>
  );
}
