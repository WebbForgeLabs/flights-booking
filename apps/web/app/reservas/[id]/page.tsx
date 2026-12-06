import { redirect } from 'next/navigation';

// why: ADR-0007 removed /reservas; old confirmation URLs must still resolve.
export default async function LegacyReservationRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/reservations/${id}`);
}
