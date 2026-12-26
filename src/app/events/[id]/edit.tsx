import { useLocalSearchParams } from 'expo-router';

import { EditEventScreen } from '@/features/events/screens/EditEventScreen';

export default function EditEventRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditEventScreen id={id} />;
}
