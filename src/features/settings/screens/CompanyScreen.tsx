import { useRouter } from 'expo-router';

import { Screen } from '@/ui';

import { CompanyForm } from '../components/CompanyForm';

export function CompanyScreen() {
  const router = useRouter();
  return (
    <Screen>
      <CompanyForm onSaved={() => router.back()} />
    </Screen>
  );
}
