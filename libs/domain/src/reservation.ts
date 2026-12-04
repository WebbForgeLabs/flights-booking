const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Reservation ID `FZ-` + 8 chars from a safe alphabet. */
export function generateReservationId(random: () => number = Math.random): string {
  let body = '';
  for (let i = 0; i < 8; i += 1) {
    const idx = Math.floor(random() * ALPHABET.length) % ALPHABET.length;
    body += ALPHABET[idx]!;
  }
  return `FZ-${body}`;
}

export function isValidReservationId(id: string): boolean {
  return /^FZ-[A-HJ-NP-Z2-9]{8}$/.test(id);
}
