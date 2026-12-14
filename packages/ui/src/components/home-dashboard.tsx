'use client';

import { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  FolderKanban,
  Layers3,
  PanelLeft,
  Presentation,
  Sparkles,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../lib/utils';
import type { PageItem } from '../lib/page-api';
import { AiAvatar } from './ai-avatar';
import { renderPageIcon } from './icon-picker';
import { Button } from './ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';

type LearnGuide = {
  id: string;
  title: string;
  summary: string;
  readTime: string;
  icon: LucideIcon;
  sections: { heading: string; body: string }[];
};

type FeaturedTemplate = {
  id: string;
  title: string;
  summary: string;
  icon: LucideIcon;
  pageIcon: string;
  includes: string[];
  content: string;
};

const LEARN_GUIDES: LearnGuide[] = [
  {
    id: 'welcome',
    title: 'Welcome to Kivo',
    summary: 'A quick tour of your workspace and the tools you will use every day.',
    readTime: '3 min read',
    icon: Sparkles,
    sections: [
      {
        heading: 'Your workspace',
        body: 'Home is your starting point. Use the sidebar to move between Home, your pages, and AI chats. Your pages belong to your account and stay available from the sidebar.',
      },
      {
        heading: 'Make it yours',
        body: 'Create a page whenever you need a place for an idea, plan, or reference. Give it a clear title, add an icon if it helps, and organize related pages beneath one another.',
      },
      {
        heading: 'Find things again',
        body: 'Recently visited on Home takes you back to pages you opened. Your saved pages remain in the sidebar, so you can return to them at any time.',
      },
    ],
  },
  {
    id: 'pages',
    title: 'Create and organize pages',
    summary: 'Learn how pages, nested pages, icons, and the sidebar work together.',
    readTime: '4 min read',
    icon: FolderKanban,
    sections: [
      {
        heading: 'Create a page',
        body: 'Choose the create-page action in the sidebar to add a blank page. Choose a Featured Template on Home when you want a useful structure to start from.',
      },
      {
        heading: 'Organize with nesting',
        body: 'Use the add-page action beside a sidebar page to create a child page. Drag related work into a simple hierarchy that makes sense to you.',
      },
      {
        heading: 'Use icons and covers',
        body: 'Select a page icon or cover from the page header when it makes the page easier to recognize. These are optional and can be changed later.',
      },
    ],
  },
  {
    id: 'writing',
    title: 'Write and format your notes',
    summary: 'Turn a blank page into clear notes with headings, lists, and rich content.',
    readTime: '4 min read',
    icon: FileText,
    sections: [
      {
        heading: 'Start with structure',
        body: 'Give the page a descriptive title, then use headings to divide longer notes into sections. Keep paragraphs focused so the important details are easy to scan.',
      },
      {
        heading: 'Format as you write',
        body: 'Use the editor toolbar and slash menu to add headings, numbered or bulleted lists, task lists, quotes, links, images, and tables.',
      },
      {
        heading: 'Keep work actionable',
        body: 'Use task lists for next steps and mark items complete as you go. You can return to any page and keep editing whenever the work changes.',
      },
    ],
  },
  {
    id: 'ai',
    title: 'Work with Kivo AI',
    summary: 'Ask AI to draft, summarize, organize, and update pages in your workspace.',
    readTime: '4 min read',
    icon: Sparkles,
    sections: [
      {
        heading: 'Ask for a clear outcome',
        body: 'Describe what you want in plain language. Kivo AI can draft a new page, summarize notes, find a page, or help revise content.',
      },
      {
        heading: 'Use page context',
        body: 'When you open AI from a page, ask it to work with that page directly. For workspace questions, name the topic or ask AI to find the relevant page.',
      },
      {
        heading: 'Review the result',
        body: 'AI may create or update pages when your request calls for it. Review the page and its content, then edit anything that needs your judgment.',
      },
    ],
  },
];

const FEATURED_TEMPLATES: FeaturedTemplate[] = [
  {
    id: 'projects',
    title: 'Projects & Tasks',
    summary: 'Plan a project, track its next steps, and keep decisions in one place.',
    icon: Target,
    pageIcon: 'target',
    includes: [
      'Project goal and status',
      'Milestones and task list',
      'Notes, decisions, and next review',
    ],
    content:
      '<h1>Project name</h1><p><strong>Status:</strong> Planning</p><h2>Project goal</h2><p>What outcome are we working toward?</p><h2>Milestones</h2><ul><li><p>Milestone 1 — owner and target date</p></li><li><p>Milestone 2 — owner and target date</p></li><li><p>Milestone 3 — owner and target date</p></li></ul><h2>Tasks</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><p>First next step</p></li><li data-type="taskItem" data-checked="false"><p>Second next step</p></li></ul><h2>Notes and decisions</h2><p>Capture important context and decisions here.</p><h2>Next review</h2><p>Date and topics to revisit.</p>',
  },
  {
    id: 'meetings',
    title: 'Meeting Notes',
    summary: 'Capture the agenda, decisions, and follow-up actions from a meeting.',
    icon: CalendarDays,
    pageIcon: 'calendar',
    includes: [
      'Meeting details and attendees',
      'Agenda and discussion notes',
      'Decisions and action items',
    ],
    content:
      '<h1>Meeting title</h1><p><strong>Date:</strong> Add date</p><p><strong>Attendees:</strong> Add names</p><h2>Purpose</h2><p>What should this meeting accomplish?</p><h2>Agenda</h2><ol><li><p>First topic</p></li><li><p>Second topic</p></li><li><p>Third topic</p></li></ol><h2>Discussion notes</h2><p>Capture the key points and context.</p><h2>Decisions</h2><ul><li><p>Decision and rationale</p></li></ul><h2>Action items</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><p>Action — owner — due date</p></li></ul>',
  },
  {
    id: 'knowledge',
    title: 'Knowledge Base',
    summary: 'Build a reusable reference page for a topic, process, or team.',
    icon: Layers3,
    pageIcon: 'library',
    includes: [
      'Topic overview and audience',
      'Guidance and key references',
      'Related pages and review date',
    ],
    content:
      '<h1>Knowledge base topic</h1><p><strong>Audience:</strong> Who will use this reference?</p><h2>Overview</h2><p>Summarize the topic and when this guide is useful.</p><h2>Key information</h2><ul><li><p>Important concept or instruction</p></li><li><p>Important concept or instruction</p></li><li><p>Important concept or instruction</p></li></ul><h2>How to use this</h2><ol><li><p>First step</p></li><li><p>Second step</p></li><li><p>Third step</p></li></ol><h2>References</h2><p>Add links to related pages and trusted sources.</p><h2>Review history</h2><p>Last reviewed: add date</p>',
  },
  {
    id: 'presentation',
    title: 'Presentation Outline',
    summary: 'Shape a clear presentation with an audience, main message, and slide plan.',
    icon: Presentation,
    pageIcon: 'layers',
    includes: ['Audience and objective', 'Core message', 'Slide-by-slide outline and close'],
    content:
      '<h1>Presentation title</h1><p><strong>Audience:</strong> Who is this for?</p><p><strong>Objective:</strong> What should the audience understand or do?</p><h2>Core message</h2><p>State the central idea in one sentence.</p><h2>Outline</h2><ol><li><p>Opening — set the context</p></li><li><p>Problem — explain what needs attention</p></li><li><p>Insight — share the evidence or learning</p></li><li><p>Recommendation — explain the proposed approach</p></li><li><p>Next steps — close with a clear action</p></li></ol><h2>Questions</h2><p>Leave space for discussion and follow-up.</p>',
  },
];

export interface HomeDashboardProps {
  user: { id?: string; email?: string; name?: string; avatar?: string } | null;
  pages: PageItem[];
  recentPageVisits?: { id: string; visitedAt: string }[];
  onSelectPage: (page: PageItem) => void;
  onCreatePageWithTemplate?: (template: { title: string; icon?: string; content: string }) => void;
  isDark: boolean;
  fillHeight?: boolean;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  onOpenAi?: () => void;
}

function flattenPages(pages: PageItem[]): PageItem[] {
  return pages.flatMap((page) => [page, ...flattenPages(page.children ?? [])]);
}

function formatVisitTime(value: string): string {
  const elapsed = Date.now() - new Date(value).getTime();
  if (!Number.isFinite(elapsed) || elapsed < 60_000) return 'Just now';
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function HomeDashboard({
  user,
  pages,
  recentPageVisits = [],
  onSelectPage,
  onCreatePageWithTemplate,
  isDark,
  fillHeight = true,
  isSidebarOpen = true,
  onToggleSidebar,
  onOpenAi,
}: HomeDashboardProps) {
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);
  const userName = user?.name?.split(' ')[0] || 'there';
  const [selectedGuide, setSelectedGuide] = useState<LearnGuide | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<FeaturedTemplate | null>(null);
  const flatPages = useMemo(() => flattenPages(pages), [pages]);
  const recentPages = recentPageVisits
    .map((visit) => ({ visit, page: flatPages.find((page) => page.id === visit.id) }))
    .filter((item): item is { visit: { id: string; visitedAt: string }; page: PageItem } =>
      Boolean(item.page)
    )
    .slice(0, 6);

  const cardClass = cn(
    'rounded-xl border transition-all duration-150',
    isDark
      ? 'border-white/[0.06] bg-[#222222] hover:bg-[#282828]'
      : 'border-black/[0.06] bg-white hover:shadow-sm'
  );
  const mutedText = isDark ? 'text-[#9b9b9b]' : 'text-[#777777]';

  return (
    <div
      className={cn(
        'relative flex flex-1 flex-col overflow-hidden',
        fillHeight ? 'h-screen' : 'h-full min-h-0',
        isDark ? 'bg-[#191919] text-[#ededed]' : 'bg-white text-[#1a1a1a]'
      )}
    >
      {!isSidebarOpen && onToggleSidebar && (
        <button
          type="button"
          onClick={onToggleSidebar}
          className="absolute left-3 top-3 z-20 rounded-md border border-black/10 bg-white p-1.5 text-[#6b6966] hover:bg-neutral-100 dark:border-white/10 dark:bg-[#202020] dark:text-[#9b9b9b] dark:hover:bg-[#2a2a2a]"
          title="Open sidebar"
        >
          <PanelLeft className="size-4" />
        </button>
      )}

      <div className="flex-1 overflow-y-auto px-4 py-10 sm:px-8 md:px-12 md:py-14 lg:px-20">
        <div className="mx-auto max-w-5xl space-y-10">
          <header className="pb-2 pt-2 text-center">
            <h1
              className={cn(
                'text-2xl font-semibold tracking-tight sm:text-3xl',
                isDark ? 'text-white' : 'text-neutral-900'
              )}
            >
              {greeting}, {userName}
            </h1>
            <p className={cn('mt-2 text-sm', mutedText)}>Your workspace, ready when you are.</p>
          </header>

          <section className="space-y-3" aria-labelledby="recently-visited-title">
            <div className={cn('flex items-center gap-1.5 text-xs font-medium', mutedText)}>
              <Clock3 className="size-3.5" />
              <h2 id="recently-visited-title">Recently visited</h2>
            </div>
            {recentPages.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {recentPages.map(({ page, visit }) => (
                  <button
                    key={page.id}
                    type="button"
                    onClick={() => onSelectPage(page)}
                    className={cn(
                      cardClass,
                      'group flex h-28 flex-col justify-between p-3 text-left'
                    )}
                  >
                    {page.icon ? (
                      renderPageIcon(page.icon, 'size-4')
                    ) : (
                      <FileText className={cn('size-4', mutedText)} />
                    )}
                    <span
                      className={cn(
                        'w-full truncate text-xs font-semibold',
                        isDark ? 'text-white' : 'text-neutral-900'
                      )}
                    >
                      {page.title || 'Untitled'}
                    </span>
                    <span className={cn('text-[11px]', mutedText)}>
                      {formatVisitTime(visit.visitedAt)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div
                className={cn(
                  'rounded-xl border border-dashed px-4 py-7 text-center text-sm',
                  isDark ? 'border-white/10 text-[#888]' : 'border-black/10 text-[#777]'
                )}
              >
                Pages you open will appear here.
              </div>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="learn-title">
            <div className={cn('flex items-center gap-1.5 text-xs font-medium', mutedText)}>
              <BookOpen className="size-3.5" />
              <h2 id="learn-title">Learn Kivo</h2>
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {LEARN_GUIDES.map((guide) => {
                const Icon = guide.icon;
                return (
                  <button
                    key={guide.id}
                    type="button"
                    onClick={() => setSelectedGuide(guide)}
                    className={cn(cardClass, 'flex min-h-40 flex-col p-4 text-left')}
                  >
                    <div
                      className={cn(
                        'mb-5 flex size-9 items-center justify-center rounded-lg',
                        isDark ? 'bg-white/[0.07] text-violet-300' : 'bg-violet-50 text-violet-700'
                      )}
                    >
                      <Icon className="size-4" />
                    </div>
                    <span
                      className={cn(
                        'text-sm font-semibold',
                        isDark ? 'text-white' : 'text-neutral-900'
                      )}
                    >
                      {guide.title}
                    </span>
                    <span className={cn('mt-1 flex-1 text-xs leading-relaxed', mutedText)}>
                      {guide.summary}
                    </span>
                    <span className={cn('mt-3 flex items-center gap-1.5 text-[11px]', mutedText)}>
                      <CheckCircle2 className="size-3.5 text-emerald-500" />
                      {guide.readTime}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-3 pb-8" aria-labelledby="featured-templates-title">
            <div className={cn('flex items-center gap-1.5 text-xs font-medium', mutedText)}>
              <Sparkles className="size-3.5" />
              <h2 id="featured-templates-title">Featured templates</h2>
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURED_TEMPLATES.map((template) => {
                const Icon = template.icon;
                return (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => setSelectedTemplate(template)}
                    className={cn(cardClass, 'group flex min-h-44 flex-col p-4 text-left')}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          'flex size-8 items-center justify-center rounded-lg',
                          isDark ? 'bg-white/[0.07] text-white' : 'bg-black/[0.05] text-black'
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span
                        className={cn(
                          'text-sm font-semibold',
                          isDark ? 'text-white' : 'text-neutral-900'
                        )}
                      >
                        {template.title}
                      </span>
                    </div>
                    <span className={cn('mt-3 text-xs leading-relaxed', mutedText)}>
                      {template.summary}
                    </span>
                    <span
                      className={cn(
                        'mt-auto pt-4 text-[11px] font-medium',
                        isDark ? 'text-violet-300' : 'text-violet-700'
                      )}
                    >
                      View template
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      <div className="fixed bottom-6 right-6 z-40">
        <button
          type="button"
          onClick={onOpenAi}
          className={cn(
            'group flex size-11 items-center justify-center rounded-full border p-0.5 shadow-lg transition-all hover:scale-105 active:scale-95',
            isDark ? 'border-white/10 bg-[#2a2a2a]' : 'border-black/10 bg-white'
          )}
          title="Ask Kivo AI"
        >
          <span className="size-full overflow-hidden rounded-full">
            <AiAvatar className="size-full rounded-full object-cover transition-transform group-hover:scale-110" />
          </span>
        </button>
      </div>

      <Dialog
        open={Boolean(selectedGuide)}
        onOpenChange={(open) => !open && setSelectedGuide(null)}
      >
        <DialogContent
          className={cn(
            'max-h-[85vh] max-w-2xl overflow-y-auto',
            isDark && 'border-white/10 bg-[#202020] text-white'
          )}
        >
          {selectedGuide && (
            <>
              <DialogHeader className="pr-7">
                <DialogTitle className="text-xl">{selectedGuide.title}</DialogTitle>
                <DialogDescription className={isDark ? 'text-[#aaa]' : undefined}>
                  {selectedGuide.summary} · {selectedGuide.readTime}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-5 py-2">
                {selectedGuide.sections.map((section) => (
                  <article key={section.heading} className="space-y-1.5">
                    <h3 className="text-sm font-semibold">{section.heading}</h3>
                    <p className={cn('text-sm leading-relaxed', mutedText)}>{section.body}</p>
                  </article>
                ))}
              </div>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>Done</DialogClose>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(selectedTemplate)}
        onOpenChange={(open) => !open && setSelectedTemplate(null)}
      >
        <DialogContent
          className={cn(
            'max-h-[85vh] max-w-xl overflow-y-auto',
            isDark && 'border-white/10 bg-[#202020] text-white'
          )}
        >
          {selectedTemplate && (
            <>
              <DialogHeader className="pr-7">
                <DialogTitle className="text-xl">{selectedTemplate.title}</DialogTitle>
                <DialogDescription className={isDark ? 'text-[#aaa]' : undefined}>
                  {selectedTemplate.summary}
                </DialogDescription>
              </DialogHeader>
              <div
                className={cn(
                  'rounded-lg border p-4',
                  isDark ? 'border-white/10 bg-black/20' : 'border-black/10 bg-neutral-50'
                )}
              >
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Included in this template
                </p>
                <ul className="space-y-2">
                  {selectedTemplate.includes.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
                <Button
                  onClick={() => {
                    onCreatePageWithTemplate?.({
                      title: selectedTemplate.title,
                      icon: selectedTemplate.pageIcon,
                      content: selectedTemplate.content,
                    });
                    setSelectedTemplate(null);
                  }}
                >
                  Use template
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default HomeDashboard;
