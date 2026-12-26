import { useRouter } from 'expo-router';

import { Button, Screen, StateView } from '@/ui';

export default function NotFoundRoute() {
  const router = useRouter();

  return (
    <Screen>
      <StateView kind="empty" title="This page does not exist" message="The link may be out of date." />
      <Button label="Go to the start page" onPress={() => router.replace('/')} />
    </Screen>
  );
}
