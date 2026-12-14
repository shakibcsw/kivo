'use client';

import { useParams, usePathname } from 'next/navigation';
import { WorkspaceLayout } from '@/components/workspace-layout';

export default function WorkspaceRouteLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const params = useParams();
  const pageId = typeof params?.pageId === 'string' ? params.pageId : null;
  const chatId = typeof params?.chatId === 'string' ? params.chatId : null;
  const section = pathname.startsWith('/chats') ? 'chat' : 'home';

  return (
    <>
      <WorkspaceLayout pageId={pageId} chatId={chatId} section={section} />
      {children}
    </>
  );
}
