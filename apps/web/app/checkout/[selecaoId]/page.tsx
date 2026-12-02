import { CheckoutForm } from '../../../features/reserva/CheckoutForm';

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ selecaoId: string }>;
}) {
  const { selecaoId } = await params;
  return <CheckoutForm selecaoId={selecaoId} />;
}
