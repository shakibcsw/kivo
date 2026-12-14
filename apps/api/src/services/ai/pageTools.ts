import { pageService } from '../page.service';
import { ApiPage } from '../../types/page';
import { sanitizeHtml, toEditorHtml } from '../../utils/htmlSanitizer';
import { AiAction } from './types';

const MAX_TITLE_LENGTH = 200;
const MAX_ICON_LENGTH = 50;
const PAGE_ICON_IDS = new Set(
  '123 person accessibility chart plus-circle plane alarm message-warning alien gamepad ambulance anchor apple plug waves bridge target package sparkles hand chevron-down-circle arrow-down-circle arrow-down download arrow-left-circle arrow-left arrow-left-to-line arrow-up-right external-link arrow-right-circle arrow-right arrow-right-to-line arrow-down-right corner-down-left corner-down-right arrow-up-circle arrow-up arrow-up-to-line move-horizontal maximize arrow-down-left move-vertical image asterisk banknote paperclip cookie baby tag briefcase credit-card smartphone power luggage party-popper moon qr-code construction circle-dot graduation-cap bath shower-head battery battery-charging zap bed bug wine beer bell bell-off volume-x shield-check bike heart eye headphones bluetooth plane-takeoff ship flame bone book library bookmark bookmark-check radio footprints archive soup coffee heart-pulse brain git-branch home pen file folder calendar clock compass sun cloud music video camera globe search key lock settings flag shield star award smile layers database code terminal send pen-tool'.split(
    ' '
  )
);
const MAX_READ_CHARS = 40_000;
const MAX_LISTED_PAGES = 300;
const MAX_DELETES_PER_REQUEST = 5;

export interface ToolContext {
  userId: string | null;
  actions: AiAction[];
  deleteCount: number;
  onAction?: (action: AiAction) => void;
}

function recordAction(ctx: ToolContext, action: AiAction) {
  ctx.actions.push(action);
  ctx.onAction?.(action);
}

type ToolArgs = Record<string, unknown>;
type ToolResult = Record<string, unknown>;

const stringProp = (description: string) => ({ type: 'string', description });

/**
 * Function declarations exposed to the model (Gemini Interactions API format).
 */
export const PAGE_TOOL_DECLARATIONS = [
  {
    type: 'function',
    name: 'list_pages',
    description:
      "Lists every page in the user's workspace (id, title, parent_id, icon, depth). Call this to find a page by name or to see how pages are organised.",
    parameters: { type: 'object', properties: {} },
  },
  {
    type: 'function',
    name: 'read_page',
    description: 'Reads one page and returns its title and its content as HTML.',
    parameters: {
      type: 'object',
      properties: { page_id: stringProp('The id of the page to read.') },
      required: ['page_id'],
    },
  },
  {
    type: 'function',
    name: 'create_page',
    description:
      'Creates a new page, optionally with initial content, a contextually fitting icon, and a relevant direct cover-image URL when one improves the page. Prefer a matching supported Lucide icon id; use an emoji only when no suitable icon exists. Omit optional media when the user opts out or no suitable image URL is known.',
    parameters: {
      type: 'object',
      properties: {
        title: stringProp('Title of the new page.'),
        content_html: stringProp('Initial page content as HTML. Omit for an empty page.'),
        parent_id: stringProp(
          'Id of the parent page to nest this page under. Omit for a top-level page.'
        ),
        icon: stringProp(
          `Optional. First choose a matching Lucide icon id from the supported list: ${[...PAGE_ICON_IDS].join(', ')}. Use one emoji only if no supported icon fits.`
        ),
        cover_image: stringProp(
          'A relevant direct image URL for the page banner, preferably a suitable Unsplash image when known. Omit if the user opts out or no reliable matching URL is known.'
        ),
      },
      required: ['title'],
    },
  },
  {
    type: 'function',
    name: 'update_page',
    description:
      "Changes a page's title, icon, cover image and/or content. Use content_mode 'append' to add content at the end, 'prepend' to add at the start, or 'replace' to rewrite the whole page. For small edits to existing text prefer replace_in_page.",
    parameters: {
      type: 'object',
      properties: {
        page_id: stringProp('The id of the page to update.'),
        title: stringProp('New title. Omit to keep the current title.'),
        icon: stringProp(
          'New supported Lucide icon id or one emoji, preferably a matching Lucide icon. Use an empty string to remove it. Omit to keep it.'
        ),
        cover_image: stringProp(
          'New cover image URL for the banner. Use an empty string to remove the cover image. Omit to keep it.'
        ),
        content_html: stringProp('HTML content to apply according to content_mode.'),
        content_mode: {
          type: 'string',
          enum: ['append', 'prepend', 'replace'],
          description:
            "Required when content_html is provided. Use 'append' only when adding new content, 'prepend' only when adding content to the beginning, and 'replace' only when rewriting the whole page body.",
        },
      },
      required: ['page_id'],
    },
  },
  {
    type: 'function',
    name: 'replace_in_page',
    description:
      "Finds exact text/HTML in a page's content and replaces it. Use this for precise edits such as fixing a typo or changing a sentence. The find string must match the page HTML exactly (use read_page first if unsure).",
    parameters: {
      type: 'object',
      properties: {
        page_id: stringProp('The id of the page to edit.'),
        find: stringProp('The exact text to find.'),
        replace_with: stringProp(
          'The text or HTML to put in its place. Use an empty string to delete the matched text.'
        ),
        replace_all: {
          type: 'boolean',
          description: 'Replace every occurrence instead of only the first. Defaults to false.',
        },
      },
      required: ['page_id', 'find', 'replace_with'],
    },
  },
  {
    type: 'function',
    name: 'delete_page',
    description:
      'Permanently deletes a page AND all of its sub-pages. This cannot be undone. Only call it when the user explicitly asked to delete that page.',
    parameters: {
      type: 'object',
      properties: { page_id: stringProp('The id of the page to delete.') },
      required: ['page_id'],
    },
  },
  {
    type: 'function',
    name: 'search_pages',
    description:
      'Searches pages across the workspace by keyword in their titles and content. Returns matching pages, snippets, and presents clickable buttons to the user.',
    parameters: {
      type: 'object',
      properties: {
        query: stringProp('The search term or keyword to find.'),
      },
      required: ['query'],
    },
  },
];

const asString = (value: unknown): string | undefined =>
  typeof value === 'string' ? value : undefined;

function requirePageId(args: ToolArgs): string | null {
  const id = asString(args.page_id)?.trim();
  return id ? id : null;
}

interface FlatPage {
  id: string;
  title: string;
  parent_id: string | null;
  icon: string | null;
  depth: number;
  updated_at?: string;
}

function flatten(pages: ApiPage[], depth = 0, out: FlatPage[] = []): FlatPage[] {
  for (const page of pages) {
    out.push({
      id: page.id,
      title: page.title,
      parent_id: page.parentId ?? null,
      icon: page.icon ?? null,
      depth,
      updated_at: page.updatedAt,
    });
    if (page.children?.length) flatten(page.children, depth + 1, out);
  }
  return out;
}

function findInTree(pages: ApiPage[], id: string): ApiPage | null {
  for (const page of pages) {
    if (page.id === id) return page;
    const found = page.children?.length ? findInTree(page.children, id) : null;
    if (found) return found;
  }
  return null;
}

function countDescendants(page: ApiPage): number {
  return (page.children ?? []).reduce((total, child) => total + 1 + countDescendants(child), 0);
}

function cleanTitle(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const title = value.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE_LENGTH);
  return title || undefined;
}

function cleanIcon(value: string | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  const icon = value.trim();
  if (!icon) return null;
  if (icon.length > MAX_ICON_LENGTH || /[<>/:]/.test(icon)) return undefined;
  const iconId = icon.toLowerCase().replace(/^lucide:/, '');
  if (PAGE_ICON_IDS.has(iconId)) return iconId;
  if (/\p{Extended_Pictographic}/u.test(icon)) return icon;
  return undefined;
}

function cleanCoverImage(value: string | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  const url = value.trim();
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/')) {
    return url.slice(0, 1000);
  }
  return undefined;
}

async function listPages(ctx: ToolContext): Promise<ToolResult> {
  const tree = await pageService.getPages(ctx.userId);
  const pages = flatten(tree);
  return {
    total: pages.length,
    truncated: pages.length > MAX_LISTED_PAGES,
    pages: pages.slice(0, MAX_LISTED_PAGES),
  };
}

async function readPage(args: ToolArgs, ctx: ToolContext): Promise<ToolResult> {
  const id = requirePageId(args);
  if (!id) return { error: 'page_id is required.' };

  const page = await pageService.getPageById(id, ctx.userId);
  if (!page) return { error: `No page found with id "${id}".` };

  const content = page.content ?? '';
  return {
    id: page.id,
    title: page.title,
    icon: page.icon ?? null,
    parent_id: page.parentId ?? null,
    content_html: content.slice(0, MAX_READ_CHARS),
    truncated: content.length > MAX_READ_CHARS,
  };
}

async function createPage(args: ToolArgs, ctx: ToolContext): Promise<ToolResult> {
  const title = cleanTitle(asString(args.title)) ?? 'Untitled';
  const parentId = asString(args.parent_id)?.trim() || null;
  const rawContent = asString(args.content_html) ?? '';
  const content = toEditorHtml(rawContent);
  if (rawContent.trim() && !content.trim()) {
    return {
      error:
        'The page content was empty after editor formatting and sanitization. Regenerate it using supported editor HTML.',
    };
  }

  if (parentId) {
    const parent = await pageService.getPageById(parentId, ctx.userId);
    if (!parent) return { error: `Parent page "${parentId}" was not found.` };
  }

  const icon = cleanIcon(asString(args.icon));
  if (icon === undefined) return { error: 'icon must be a supported Lucide icon id or one emoji.' };

  const page = await pageService.createPage({
    userId: ctx.userId,
    parentId,
    title,
    icon: icon ?? null,
    coverImage: cleanCoverImage(asString(args.cover_image)) ?? null,
    content,
  });

  recordAction(ctx, { type: 'created', pageId: page.id, title: page.title });
  return {
    ok: true,
    id: page.id,
    title: page.title,
    parent_id: page.parentId ?? null,
    content_saved: page.content === content,
    content_char_count: page.content?.length ?? 0,
  };
}

async function updatePage(args: ToolArgs, ctx: ToolContext): Promise<ToolResult> {
  const id = requirePageId(args);
  if (!id) return { error: 'page_id is required.' };

  const existing = await pageService.getPageById(id, ctx.userId);
  if (!existing) return { error: `No page found with id "${id}".` };

  const updates: Partial<ApiPage> = {};

  const title = cleanTitle(asString(args.title));
  if (title !== undefined) updates.title = title;

  if (args.icon !== undefined) {
    const icon = cleanIcon(asString(args.icon));
    if (icon === undefined)
      return {
        error:
          'icon must be a supported Lucide icon id or one emoji, or an empty string to remove it.',
      };
    updates.icon = icon;
  }

  if (args.cover_image !== undefined) {
    const coverImage = cleanCoverImage(asString(args.cover_image));
    if (coverImage === undefined && asString(args.cover_image)?.trim()) {
      return {
        error: 'cover_image must be a valid http/https image URL, or empty string to remove it.',
      };
    }
    updates.coverImage = coverImage ?? null;
  }

  const contentHtml = asString(args.content_html);
  if (contentHtml !== undefined) {
    const mode = asString(args.content_mode);
    if (!mode) {
      return {
        error:
          "content_mode is required when content_html is provided. Choose append, prepend, or replace based on the user's request.",
      };
    }
    const html = toEditorHtml(contentHtml);
    if (contentHtml.trim() && !html.trim()) {
      return {
        error:
          'The page content was empty after editor formatting and sanitization. Regenerate it using supported editor HTML.',
      };
    }
    const current = existing.content ?? '';

    if (mode === 'replace') updates.content = html;
    else if (mode === 'prepend') updates.content = html + current;
    else if (mode === 'append') updates.content = current + html;
    else return { error: "content_mode must be 'append', 'prepend' or 'replace'." };
  }

  if (Object.keys(updates).length === 0) {
    return { error: 'Nothing to update: provide title, icon, cover_image or content_html.' };
  }

  const updated = await pageService.updatePage(id, updates, ctx.userId);
  if (!updated) return { error: `Could not update page "${id}".` };

  recordAction(ctx, { type: 'updated', pageId: updated.id, title: updated.title });
  return {
    ok: true,
    id: updated.id,
    title: updated.title,
    updated_fields: Object.keys(updates),
    ...(updates.content !== undefined
      ? {
          content_saved: updated.content === updates.content,
          content_char_count: updated.content?.length ?? 0,
        }
      : {}),
  };
}

async function replaceInPage(args: ToolArgs, ctx: ToolContext): Promise<ToolResult> {
  const id = requirePageId(args);
  if (!id) return { error: 'page_id is required.' };

  const find = asString(args.find);
  const replaceWith = asString(args.replace_with);
  if (!find) return { error: 'find must be a non-empty string.' };
  if (replaceWith === undefined)
    return { error: 'replace_with is required (use "" to delete the text).' };

  const existing = await pageService.getPageById(id, ctx.userId);
  if (!existing) return { error: `No page found with id "${id}".` };

  const current = existing.content ?? '';
  const occurrences = current.split(find).length - 1;
  if (occurrences === 0) {
    return {
      error:
        'The text to find was not found in the page. Call read_page and copy the exact text/HTML.',
    };
  }

  const replacement = sanitizeHtml(replaceWith);
  const replaceAll = args.replace_all === true;
  const next = replaceAll
    ? current.split(find).join(replacement)
    : current.replace(find, () => replacement);

  const updated = await pageService.updatePage(id, { content: next }, ctx.userId);
  if (!updated) return { error: `Could not update page "${id}".` };

  recordAction(ctx, { type: 'updated', pageId: updated.id, title: updated.title });
  return {
    ok: true,
    id: updated.id,
    replaced: replaceAll ? occurrences : 1,
    occurrences_found: occurrences,
  };
}

async function deletePage(args: ToolArgs, ctx: ToolContext): Promise<ToolResult> {
  const id = requirePageId(args);
  if (!id) return { error: 'page_id is required.' };

  if (ctx.deleteCount >= MAX_DELETES_PER_REQUEST) {
    return {
      error: `At most ${MAX_DELETES_PER_REQUEST} pages can be deleted per request. Ask the user to confirm and continue in a new message.`,
    };
  }

  const tree = await pageService.getPages(ctx.userId);
  const target = findInTree(tree, id);
  if (!target) return { error: `No page found with id "${id}".` };

  const subPages = countDescendants(target);
  const ok = await pageService.deletePage(id, ctx.userId);
  if (!ok) return { error: `Could not delete page "${id}".` };

  ctx.deleteCount += 1;
  recordAction(ctx, { type: 'deleted', pageId: id, title: target.title });
  return { ok: true, id, title: target.title, deleted_sub_pages: subPages };
}

async function searchPages(args: ToolArgs, ctx: ToolContext): Promise<ToolResult> {
  const queryText = asString(args.query)?.trim();
  if (!queryText) return { error: 'query is required.' };

  const matches = await pageService.searchPages(queryText, ctx.userId);
  for (const page of matches) {
    recordAction(ctx, { type: 'found', pageId: page.id, title: page.title });
  }

  return {
    total: matches.length,
    query: queryText,
    pages: matches.map((p) => {
      const plain = (p.content || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      const snippet = plain.length > 200 ? plain.slice(0, 200) + '...' : plain;
      return {
        id: p.id,
        title: p.title,
        icon: p.icon ?? null,
        snippet,
        updated_at: p.updatedAt,
      };
    }),
  };
}

/**
 * Runs one tool call. Failures are returned as { error } so the model can recover or explain.
 */
export async function executePageTool(
  name: string,
  args: unknown,
  ctx: ToolContext
): Promise<ToolResult> {
  const safeArgs: ToolArgs = args && typeof args === 'object' ? (args as ToolArgs) : {};

  switch (name) {
    case 'list_pages':
      return listPages(ctx);
    case 'read_page':
      return readPage(safeArgs, ctx);
    case 'create_page':
      return createPage(safeArgs, ctx);
    case 'update_page':
      return updatePage(safeArgs, ctx);
    case 'replace_in_page':
      return replaceInPage(safeArgs, ctx);
    case 'delete_page':
      return deletePage(safeArgs, ctx);
    case 'search_pages':
      return searchPages(safeArgs, ctx);
    default:
      return { error: `Unknown tool "${name}".` };
  }
}
