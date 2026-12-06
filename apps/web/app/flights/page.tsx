import { FlightList } from '../../features/booking/FlightList';

export default async function FlightsPage({
  searchParams,
}: {
  searchParams: Promise<{ searchId?: string }>;
}) {
  const { searchId } = await searchParams;
  if (!searchId) {
    return <p className="error">Provide a valid search.</p>;
  }
  return <FlightList searchId={searchId} />;
}
