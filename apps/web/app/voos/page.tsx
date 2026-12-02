import { ListaVoos } from '../../features/reserva/ListaVoos';

export default async function VoosPage({
  searchParams,
}: {
  searchParams: Promise<{ buscaId?: string }>;
}) {
  const { buscaId } = await searchParams;
  if (!buscaId) {
    return <p className="erro">Informe uma busca válida.</p>;
  }
  return <ListaVoos buscaId={buscaId} />;
}
