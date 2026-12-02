import { RevisaoPainel } from '../../../features/reserva/RevisaoPainel';

export default async function RevisaoPage({
  params,
}: {
  params: Promise<{ selecaoId: string }>;
}) {
  const { selecaoId } = await params;
  return <RevisaoPainel selecaoId={selecaoId} />;
}
