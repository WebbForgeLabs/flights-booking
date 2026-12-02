import type { Store } from '@zephyr/db';
import type { PaymentPort } from '@zephyr/payments';
import type { FlightProvider } from '../flights/provider.js';

export type AppDeps = {
  store: Store;
  storeKind: 'memory' | 'postgres';
  payments: PaymentPort;
  flights: FlightProvider;
  now: () => Date;
};
