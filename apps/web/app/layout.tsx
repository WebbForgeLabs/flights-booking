import { headers } from 'next/headers';
import { FunnelTransitionProvider } from '../features/booking/FunnelTransition';
import './globals.css';

export const metadata = {
  title: 'Flights Zephyr',
  description: 'Flight search and booking (demo)',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const nonce = h.get('x-nonce') ?? undefined;
  return (
    <html lang="en">
      <body data-nonce={nonce}>
        <FunnelTransitionProvider>
          <header className="shell" style={{ paddingBottom: 0 }}>
            <p style={{ margin: 0, fontWeight: 700, letterSpacing: '0.04em' }}>FLIGHTS ZEPHYR</p>
          </header>
          <main className="shell">{children}</main>
        </FunnelTransitionProvider>
      </body>
    </html>
  );
}
