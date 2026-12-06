import { ReviewPanel } from '../../../features/booking/ReviewPanel';

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ selectionId: string }>;
}) {
  const { selectionId } = await params;
  return <ReviewPanel selectionId={selectionId} />;
}
