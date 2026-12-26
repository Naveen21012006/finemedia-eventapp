import { StateView } from '@/ui';

export function MissingEvent() {
  return <StateView kind="empty" title="This event does not exist" message="It may have been deleted." />;
}
