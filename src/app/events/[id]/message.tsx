import { useLocalSearchParams } from 'expo-router';

import { MessageScreen } from '@/features/whatsapp/screens/MessageScreen';

export default function MessageRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <MessageScreen eventId={id} />;
}
