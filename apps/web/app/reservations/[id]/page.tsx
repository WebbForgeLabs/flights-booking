import { Confirmation } from '../../../features/booking/Confirmation';

export default async function ReservationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <Confirmation reservationId={id} />;
}
