import { CheckoutForm } from '../../../features/booking/CheckoutForm';

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ selectionId: string }>;
}) {
  const { selectionId } = await params;
  return <CheckoutForm selectionId={selectionId} />;
}
