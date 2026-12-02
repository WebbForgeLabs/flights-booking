import { Confirmacao } from '../../../features/reserva/Confirmacao';

export default async function ReservaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <Confirmacao reservationId={id} />;
}
