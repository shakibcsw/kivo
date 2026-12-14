import { API_CONFIG } from '@/constants/auth';
import { type User } from '@react-native-google-signin/google-signin';

export interface MobilePage {
  id: string;
  title: string;
  icon?: string | null;
  coverImage?: string | null;
  content?: string | null;
  parentId?: string | null;
  children?: MobilePage[];
}

export interface MobileChatSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface MobileChatDetails extends MobileChatSummary {
  messages: {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    createdAt: string;
  }[];
}

export interface MobileAiChatResponse {
  reply: string;
  actions: { type: 'created' | 'updated' | 'deleted' | 'found'; pageId: string; title: string }[];
  chat?: MobileChatSummary;
}

export interface BackendAuthResponse {
  statusCode: number;
  data: {
    user: User['user'];
    token: string;
  } | null;
  message: string;
  success: boolean;
}

async function apiRequest<T>(
  path: string,
  token: string,
  method: 'GET' | 'POST' | 'PUT' = 'GET',
  body?: unknown
): Promise<T> {
  const response = await fetch(`${API_CONFIG.baseUrl}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(json?.message || `Request failed (${response.status}).`);
  }
  return json?.data as T;
}

export function fetchWorkspacePages(token: string): Promise<MobilePage[]> {
  return apiRequest<MobilePage[]>('/api/pages', token);
}

export function createWorkspacePage(token: string, page: Partial<MobilePage>): Promise<MobilePage> {
  return apiRequest<MobilePage>('/api/pages', token, 'POST', page);
}

export function fetchWorkspacePage(token: string, id: string): Promise<MobilePage> {
  return apiRequest<MobilePage>(`/api/pages/${encodeURIComponent(id)}`, token);
}

export function updateWorkspacePage(
  token: string,
  id: string,
  updates: Partial<MobilePage>
): Promise<MobilePage> {
  return apiRequest<MobilePage>(`/api/pages/${encodeURIComponent(id)}`, token, 'PUT', updates);
}

export function fetchWorkspaceChats(token: string): Promise<MobileChatSummary[]> {
  return apiRequest<MobileChatSummary[]>('/api/ai/chats', token);
}

export function fetchWorkspaceChat(token: string, id: string): Promise<MobileChatDetails> {
  return apiRequest<MobileChatDetails>(`/api/ai/chats/${encodeURIComponent(id)}`, token);
}

export function sendWorkspaceAiMessage(
  token: string,
  message: string,
  chatId?: string
): Promise<MobileAiChatResponse> {
  return apiRequest<MobileAiChatResponse>('/api/ai/chat', token, 'POST', {
    message,
    chatId,
  });
}

/**
 * Send mobile Google auth details to backend API for verification and logging
 */
export async function syncGoogleAuthWithBackend(
  user: User['user'],
  idToken?: string | null
): Promise<BackendAuthResponse | null> {
  const url = `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.mobileGoogleAuth}`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        user,
        idToken: idToken ?? null,
      }),
    });

    if (!response.ok) {
      console.warn(`[API] Auth sync returned status ${response.status}`);
      return null;
    }

    const data: BackendAuthResponse = await response.json();
    return data;
  } catch (error) {
    console.warn(`[API] Could not connect to backend at ${url}:`, error);
    return null;
  }
}

/**
 * Notify backend API of user logout for server-side logging and session termination
 */
export async function notifyBackendLogout(user?: User['user'] | null): Promise<boolean> {
  const url = `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.logout}`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        user: user ?? null,
        userId: user?.id ?? null,
        email: user?.email ?? null,
      }),
    });

    return response.ok;
  } catch (error) {
    console.warn(`[API] Could not send logout to backend at ${url}:`, error);
    return false;
  }
}
