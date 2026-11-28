import { BalancePlaces } from '@/components/dashboard/BalancePlaces';
import { useAuth } from '@/context/AuthContext';

export function BalancePlacesScreen() {
  const { user } = useAuth();
  if (!user) return null;
  return <main className="mx-auto max-w-md px-4 pb-32 pt-8"><BalancePlaces userId={user.id} /></main>;
}
