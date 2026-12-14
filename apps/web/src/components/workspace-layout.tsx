'use client';

import { useState, useEffect, useCallback } from 'react';
import { FileQuestion } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { WebSidebar } from '@/components/sidebar';
import { useAuth } from '@/lib/auth-context';
import { PageView } from '@repo/ui/components/page-view';
import { ChatView } from '@repo/ui/components/chat-view';
import { HomeDashboard } from '@repo/ui/components/home-dashboard';
import {
  PageItem,
  fetchPagesFromApi,
  createPageInApi,
  deletePageFromApi,
  findPageById,
  insertPageInTree,
  updatePageInTree,
  deletePageFromTree,
} from '@repo/ui/lib/page-api';
import { fetchAiChats, deleteAiChat, type ChatSummary } from '@repo/ui/lib/ai-api';

export interface WorkspaceLayoutProps {
  pageId?: string | null;
  chatId?: string | null;
  section?: 'home' | 'chat';
}

export function WorkspaceLayout({
  pageId = null,
  chatId = null,
  section = 'home',
}: WorkspaceLayoutProps) {
  const router = useRouter();
  const { user, token, isAuthenticated, isLoading, signOut } = useAuth();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Active navigation tab ('home' | 'chat' | pageId)
  const [activeItem, setActiveItem] = useState<string>(
    section === 'chat' || chatId ? 'chat' : pageId || 'home'
  );

  // Pages & Chats state
  const [pages, setPages] = useState<PageItem[]>([]);
  const [recentPageVisits, setRecentPageVisits] = useState<{ id: string; visitedAt: string }[]>([]);
  const [hasLoadedRecentPageVisits, setHasLoadedRecentPageVisits] = useState(false);
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [selectedPageId, setSelectedPageId] = useState<string | null>(pageId);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(chatId);
  const [pendingChatId, setPendingChatId] = useState<string | null>(null);
  const [isLoadingPages, setIsLoadingPages] = useState<boolean>(true);
  const [hasOpenedChat, setHasOpenedChat] = useState(section === 'chat' || Boolean(chatId));

  const recentPageVisitsKey = user?.id ? `kivo:recent-page-visits:${user.id}` : null;

  useEffect(() => {
    setHasLoadedRecentPageVisits(false);
    setRecentPageVisits([]);
    if (!recentPageVisitsKey || typeof window === 'undefined') return;

    try {
      const saved = window.localStorage.getItem(recentPageVisitsKey);
      const parsed = saved ? JSON.parse(saved) : [];
      setRecentPageVisits(
        Array.isArray(parsed)
          ? parsed.filter(
              (visit): visit is { id: string; visitedAt: string } =>
                typeof visit?.id === 'string' && typeof visit?.visitedAt === 'string'
            )
          : []
      );
    } catch {
      setRecentPageVisits([]);
    } finally {
      setHasLoadedRecentPageVisits(true);
    }
  }, [recentPageVisitsKey]);

  useEffect(() => {
    if (!recentPageVisitsKey || !hasLoadedRecentPageVisits || !pageId) return;
    setRecentPageVisits((current) => {
      const next = [
        { id: pageId, visitedAt: new Date().toISOString() },
        ...current.filter((visit) => visit.id !== pageId),
      ].slice(0, 20);
      window.localStorage.setItem(recentPageVisitsKey, JSON.stringify(next));
      return next;
    });
  }, [pageId, recentPageVisitsKey, hasLoadedRecentPageVisits]);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  }, []);

  // Redirect to login if user is not authenticated once auth finishes loading
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  // Keep selection in sync as the shared workspace layout serves different routes.
  useEffect(() => {
    if (section === 'chat') setHasOpenedChat(true);
    setSelectedPageId(pageId || null);
    setSelectedChatId(section === 'chat' ? chatId || null : null);
    setPendingChatId(null);
    setActiveItem(section === 'chat' ? 'chat' : pageId || 'home');
  }, [pageId, chatId, section]);

  // Fetch cloud pages and saved chats
  const loadWorkspaceData = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoadingPages(true);
    try {
      const [pagesData, chatsData] = await Promise.all([
        fetchPagesFromApi(token),
        fetchAiChats(token),
      ]);
      setPages(pagesData);
      setChats(chatsData);
    } catch (err) {
      console.error('[Web] Failed to fetch workspace data:', err);
    } finally {
      setIsLoadingPages(false);
    }
  }, [isAuthenticated, token]);

  useEffect(() => {
    if (isAuthenticated) {
      loadWorkspaceData();
    }
  }, [isAuthenticated, loadWorkspaceData]);

  // Create page in cloud database and navigate to /p/[id]
  const handleCreatePage = useCallback(
    async (parentId?: string | null) => {
      try {
        const created = await createPageInApi(
          {
            title: 'Untitled',
            parentId: parentId || null,
            icon: null,
            coverImage: null,
            quote: null,
            content: '',
          },
          token
        );
        if (created) {
          setPages((prev) => insertPageInTree(prev, created, parentId));
          setSelectedPageId(created.id);
          router.push(`/p/${created.id}`);
        }
      } catch (err) {
        console.error('[Web] Failed to create page:', err);
      }
    },
    [token, router]
  );

  // Delete page from cloud database
  const handleDeletePage = useCallback(
    async (id: string) => {
      try {
        const ok = await deletePageFromApi(id, token);
        if (ok) {
          setPages((prev) => deletePageFromTree(prev, id));
        }
      } catch (err) {
        console.error('[Web] Failed to delete page:', err);
      }
    },
    [token]
  );

  // Update page in local tree when changed in PageView
  const handlePageUpdate = useCallback((updatedPage: PageItem) => {
    setPages((prev) => updatePageInTree(prev, updatedPage.id, updatedPage));
  }, []);

  // Handle AI actions (pages created, deleted, updated by sidebar agent or chat)
  const handleAiPagesChanged = useCallback(
    async (_actions: any[]): Promise<PageItem[] | void> => {
      try {
        const fresh = await fetchPagesFromApi(token);
        setPages(fresh);

        // Stay on the current route if its page was deleted; the unavailable state explains what happened.
        return fresh;
      } catch (err) {
        console.error('[Web] Failed to reload pages after AI actions:', err);
      }
    },
    [token]
  );

  // Select page from tree: navigates to /p/[pageId]
  const handleSelectPage = useCallback(
    (page: PageItem) => {
      setSelectedPageId(page.id);
      router.push(`/p/${page.id}`);
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setIsSidebarOpen(false);
      }
    },
    [router]
  );

  // Navigation tab switcher (Home vs Chat)
  const handleSelectItem = useCallback(
    (item: string) => {
      if (item === 'chat') {
        setHasOpenedChat(true);
        setActiveItem('chat');
        router.push('/chats');
      } else {
        setActiveItem('home');
        setSelectedPageId(null);
        router.push('/home');
      }
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setIsSidebarOpen(false);
      }
    },
    [router]
  );

  // Select chat from sidebar list: navigates to /chats/[id]
  const handleSelectChat = useCallback(
    (chat: ChatSummary) => {
      setHasOpenedChat(true);
      setSelectedChatId(chat.id);
      setActiveItem('chat');
      router.push(`/chats/${chat.id}`);
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setIsSidebarOpen(false);
      }
    },
    [router]
  );

  // Create new page with template from HomeDashboard
  const handleCreatePageWithTemplate = useCallback(
    async (template: { title: string; icon?: string; content: string }) => {
      try {
        const created = await createPageInApi(
          {
            title: template.title,
            parentId: null,
            icon: template.icon || null,
            coverImage: null,
            quote: null,
            content: template.content,
          },
          token
        );
        if (created) {
          setPages((prev) => insertPageInTree(prev, created, null));
          setSelectedPageId(created.id);
          router.push(`/p/${created.id}`);
          if (typeof window !== 'undefined' && window.innerWidth < 768) {
            setIsSidebarOpen(false);
          }
        }
      } catch (err) {
        console.error('[Web] Failed to create page with template:', err);
      }
    },
    [token, router]
  );

  // Create new chat: navigates to /chats
  const handleCreateChat = useCallback(() => {
    setHasOpenedChat(true);
    setSelectedChatId(null);
    setActiveItem('chat');
    router.push('/chats');
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  }, [router]);

  // Delete chat
  const handleDeleteChat = useCallback(
    async (chatIdToDelete: string) => {
      await deleteAiChat(chatIdToDelete, token);
      setChats((prev) => prev.filter((c) => c.id !== chatIdToDelete));
      if (selectedChatId === chatIdToDelete) {
        setSelectedChatId(null);
        router.push('/chats');
      }
    },
    [token, selectedChatId, router]
  );

  // When a chat is created upon first message in ChatView: updates route to /chats/[newChatId]
  const handleChatCreated = useCallback(
    (newChatId: string) => {
      setPendingChatId(null);
      setSelectedChatId(newChatId);
      // Refresh chats list so sidebar shows it immediately
      fetchAiChats(token).then((data) => setChats(data));
      router.replace(`/chats/${newChatId}`);
    },
    [token, router]
  );

  const handleChatStarted = useCallback((chat: ChatSummary) => {
    setPendingChatId(chat.id);
    setChats((prev) => [chat, ...prev.filter((item) => item.id !== chat.id)]);
  }, []);

  const isDark = mounted ? resolvedTheme === 'dark' : true;
  const isChatActive = activeItem === 'chat';
  const selectedPage = selectedPageId ? findPageById(pages, selectedPageId) : null;

  if (isLoading || !isAuthenticated) {
    return (
      <div className="h-screen w-screen flex overflow-hidden bg-[#191919] text-[#ededed]">
        <aside className="hidden w-[272px] shrink-0 border-r border-white/[0.06] p-4 md:block">
          <div className="mb-7 h-7 w-28 animate-pulse rounded bg-white/[0.06]" />
          <div className="mb-5 h-8 animate-pulse rounded-lg bg-white/[0.05]" />
          <div className="mb-7 flex gap-2">
            <div className="h-8 w-20 animate-pulse rounded-lg bg-white/[0.08]" />
            <div className="h-8 w-8 animate-pulse rounded-lg bg-white/[0.05]" />
          </div>
          <div className="space-y-3">
            {[0, 1, 2, 3, 4].map((row) => (
              <div key={row} className="flex h-7 items-center gap-2 animate-pulse">
                <div className="size-4 rounded bg-white/[0.06]" />
                <div
                  className="h-2.5 rounded bg-white/[0.06]"
                  style={{ width: `${52 + row * 7}%` }}
                />
              </div>
            ))}
          </div>
        </aside>
        <main className="flex-1 p-6 md:p-10">
          <div className="mb-10 h-10 w-56 animate-pulse rounded-lg bg-white/[0.06]" />
          <div className="max-w-3xl space-y-5">
            {[0, 1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-4 animate-pulse rounded bg-white/[0.05]"
                style={{ width: `${88 - row * 9}%` }}
              />
            ))}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div
      className={`h-screen w-screen flex flex-row overflow-hidden select-none transition-colors duration-150 ${
        isDark
          ? 'bg-[#191919] text-[#ededed] selection:bg-blue-500/30 selection:text-white'
          : 'bg-[#ffffff] text-[#1a1a1a] selection:bg-blue-500/20 selection:text-blue-900'
      }`}
    >
      {/* Mobile Backdrop Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Notion-style Left Sidebar */}
      {isSidebarOpen && (
        <WebSidebar
          user={user}
          onToggleSidebar={() => setIsSidebarOpen(false)}
          activeItem={isChatActive ? 'chat' : 'home'}
          onSelectItem={handleSelectItem}
          onSignOut={() => signOut()}
          pages={pages}
          isLoadingPages={isLoadingPages}
          selectedPageId={selectedPageId}
          onSelectPage={handleSelectPage}
          onCreatePage={handleCreatePage}
          onDeletePage={handleDeletePage}
          chats={chats}
          selectedChatId={pendingChatId || selectedChatId}
          onSelectChat={handleSelectChat}
          onCreateChat={handleCreateChat}
          onDeleteChat={handleDeleteChat}
        />
      )}

      {/* Right Column */}
      <div className="flex-1 h-screen flex flex-col overflow-hidden relative">
        {hasOpenedChat && (
          <div className={isChatActive ? 'flex flex-1 min-h-0' : 'hidden'}>
            <ChatView
              chatId={selectedChatId}
              onChatStarted={handleChatStarted}
              onChatCreated={handleChatCreated}
              onTitleUpdated={(newTitle) => {
                setChats((prev) =>
                  prev.map((c) => (c.id === selectedChatId ? { ...c, title: newTitle } : c))
                );
              }}
              onDeleteChat={handleDeleteChat}
              onNavigateToPage={(pageId) => {
                setSelectedPageId(pageId);
                router.push(`/p/${pageId}`);
              }}
              token={token}
              isDark={isDark}
              showHeader={true}
              isSidebarOpen={isSidebarOpen}
              onToggleSidebar={() => setIsSidebarOpen(true)}
              onPagesChanged={handleAiPagesChanged}
            />
          </div>
        )}
        {!isChatActive && selectedPageId && selectedPage && (
          /* Real Page with Tiptap Editor & Cover Banner matching user screenshot */
          <PageView
            page={selectedPage}
            onPageUpdate={handlePageUpdate}
            token={token}
            isDark={isDark}
            showHeader={true}
            isSidebarOpen={isSidebarOpen}
            onToggleSidebar={() => setIsSidebarOpen(true)}
            onPagesChanged={handleAiPagesChanged}
          />
        )}
        {!isChatActive && !(selectedPageId && selectedPage) && isLoadingPages && (
          /* Loading State */
          <div
            role="status"
            aria-label="Loading workspace content"
            className="flex-1 overflow-y-auto px-6 py-10 md:px-16"
          >
            <div className="mx-auto max-w-3xl animate-pulse space-y-5">
              <div className="mb-10 h-11 w-64 rounded-lg bg-current opacity-[0.07]" />
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <div
                  key={row}
                  className="h-4 rounded bg-current opacity-[0.06]"
                  style={{ width: `${92 - row * 8}%` }}
                />
              ))}
            </div>
          </div>
        )}
        {!isChatActive && selectedPageId && !selectedPage && !isLoadingPages && (
          <main className="flex flex-1 items-center justify-center overflow-y-auto px-6 py-12">
            <div className="mx-auto max-w-md text-center">
              <div
                className={`mx-auto mb-4 flex size-12 items-center justify-center rounded-full ${isDark ? 'bg-white/[0.06] text-[#a0a0a0]' : 'bg-black/[0.05] text-[#777]'}`}
              >
                <FileQuestion className="size-5" />
              </div>
              <h1 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                This page isn’t available
              </h1>
              <p
                className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-[#999]' : 'text-[#777]'}`}
              >
                It may have been deleted, or you may not have access to it.
              </p>
              <button
                type="button"
                onClick={() => handleSelectItem('home')}
                className={`mt-5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isDark ? 'bg-white/[0.08] text-white hover:bg-white/[0.12]' : 'bg-black/[0.06] text-neutral-900 hover:bg-black/[0.1]'}`}
              >
                Go to Home
              </button>
            </div>
          </main>
        )}
        {!isChatActive && !selectedPageId && !isLoadingPages && (
          /* Home Dashboard matching screenshot */
          <HomeDashboard
            user={user}
            pages={pages}
            recentPageVisits={recentPageVisits}
            onSelectPage={handleSelectPage}
            onCreatePageWithTemplate={handleCreatePageWithTemplate}
            isDark={isDark}
            isSidebarOpen={isSidebarOpen}
            onToggleSidebar={() => setIsSidebarOpen(true)}
            onOpenAi={() => router.push('/chats')}
          />
        )}
      </div>
    </div>
  );
}

export default WorkspaceLayout;
