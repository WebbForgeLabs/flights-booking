import { redirect } from 'next/navigation';

/** why: preserve confirmation links issued under the pre-ADR-0007 Portuguese path. */
export default async function LegacyReservationRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/reservations/${id}`);
}
