import { Outlet } from 'react-router';
import { PageFrame } from './PageFrame';

export function PublicLayout() {
  return (
    <PageFrame>
      <Outlet />
    </PageFrame>
  );
}
