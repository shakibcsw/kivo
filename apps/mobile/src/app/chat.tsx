import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Fonts } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  fetchWorkspaceChat,
  fetchWorkspaceChats,
  sendWorkspaceAiMessage,
  type MobileChatDetails,
  type MobileChatSummary,
} from '@/services/api-client';

type LocalMessage = { id: string; role: 'user' | 'assistant'; content: string };

export default function ChatScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ chatId?: string; new?: string }>();
  const { apiToken } = useAuth();
  const isDark = useColorScheme() === 'dark';
  const [chats, setChats] = useState<MobileChatSummary[]>([]);
  const [chatId, setChatId] = useState<string | null>(params.chatId ?? null);
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const isNewConversation = params.new === '1' && !chatId;

  const colors = isDark
    ? {
        bg: '#111214',
        surface: '#1c1e21',
        border: 'rgba(255,255,255,0.08)',
        text: '#f5f5f5',
        muted: '#9a9da3',
        userBubble: '#303237',
        aiBubble: '#1c1e21',
        input: '#202226',
      }
    : {
        bg: '#f7f7f5',
        surface: '#ffffff',
        border: 'rgba(0,0,0,0.08)',
        text: '#202124',
        muted: '#6f7379',
        userBubble: '#e9e9e7',
        aiBubble: '#ffffff',
        input: '#ffffff',
      };

  const loadChats = useCallback(async () => {
    if (!apiToken) return;
    try {
      setChats(await fetchWorkspaceChats(apiToken));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load chats.');
    }
  }, [apiToken]);

  useEffect(() => {
    void loadChats();
  }, [loadChats]);

  useEffect(() => {
    if (params.chatId) {
      setChatId(params.chatId);
      return;
    }
    if (params.new === '1') {
      setChatId(null);
      setMessages([]);
    }
  }, [params.chatId, params.new]);

  useEffect(() => {
    if (!apiToken || !chatId) return;
    let active = true;
    setIsLoading(true);
    fetchWorkspaceChat(apiToken, chatId)
      .then((chat: MobileChatDetails) => {
        if (active)
          setMessages(
            chat.messages
              .filter((message) => message.role !== 'system')
              .map((message) => ({
                id: message.id,
                role: message.role as 'user' | 'assistant',
                content: message.content,
              }))
          );
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load this chat.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiToken, chatId]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const openChat = (id: string) => router.push({ pathname: '/chat', params: { chatId: id } });
  const startNewChat = () => {
    setChatId(null);
    setMessages([]);
    setError(null);
    router.push({ pathname: '/chat', params: { new: '1' } });
  };

  const sendMessage = async () => {
    const message = input.trim();
    if (!message || !apiToken || isSending) return;
    setInput('');
    setError(null);
    setIsSending(true);
    const userMessage: LocalMessage = { id: `user-${Date.now()}`, role: 'user', content: message };
    const assistantId = `assistant-${Date.now()}`;
    setMessages((current) => [
      ...current,
      userMessage,
      { id: assistantId, role: 'assistant', content: '' },
    ]);
    try {
      const result = await sendWorkspaceAiMessage(apiToken, message, chatId ?? undefined);
      setMessages((current) =>
        current.map((item) => (item.id === assistantId ? { ...item, content: result.reply } : item))
      );
      if (result.chat?.id) {
        setChatId(result.chat.id);
        setChats((current) => [
          result.chat!,
          ...current.filter((chat) => chat.id !== result.chat!.id),
        ]);
        if (!chatId) router.replace({ pathname: '/chat', params: { chatId: result.chat.id } });
      }
      await loadChats();
    } catch (cause) {
      setMessages((current) => current.filter((item) => item.id !== assistantId));
      setError(cause instanceof Error ? cause.message : 'Could not send your message.');
    } finally {
      setIsSending(false);
    }
  };

  if (!chatId && !isNewConversation) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.replace('/home')} style={styles.headerIcon}>
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Chats</Text>
          <TouchableOpacity
            onPress={startNewChat}
            style={[
              styles.newChatButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="create-outline" size={19} color={colors.text} />
          </TouchableOpacity>
        </View>
        {chats.length ? (
          <FlatList
            data={chats}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingBottom: insets.bottom + 24,
              gap: 8,
            }}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => openChat(item.id)}
                style={[
                  styles.chatRow,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View
                  style={[styles.chatIcon, { backgroundColor: isDark ? '#292b30' : '#f0f0ee' }]}
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={17} color={colors.muted} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[styles.chatTitle, { color: colors.text }]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.chatDate, { color: colors.muted }]}>
                    {new Date(item.updatedAt).toLocaleDateString()}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={15} color={colors.muted} />
              </TouchableOpacity>
            )}
          />
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="chatbubble-ellipses-outline" size={28} color={colors.muted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No chats yet</Text>
            <Text style={[styles.emptyText, { color: colors.muted }]}>
              Start a conversation with Kivo AI.
            </Text>
            <TouchableOpacity
              onPress={startNewChat}
              style={[styles.startButton, { backgroundColor: isDark ? '#303237' : '#222326' }]}
            >
              <Text style={styles.startButtonText}>Ask AI</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/home')} style={styles.headerIcon}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Ask Kivo AI</Text>
        <TouchableOpacity
          onPress={startNewChat}
          style={[
            styles.newChatButton,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="create-outline" size={19} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.messageList}
        keyboardShouldPersistTaps="handled"
      >
        {!messages.length && !isLoading ? (
          <View style={styles.chatWelcome}>
            <View style={[styles.aiMark, { backgroundColor: colors.surface }]}>
              <Ionicons name="sparkles-outline" size={22} color={colors.text} />
            </View>
            <Text style={[styles.welcomeTitle, { color: colors.text }]}>
              What can I help you with?
            </Text>
            <Text style={[styles.emptyText, { color: colors.muted }]}>
              Ask a question or ask Kivo to work with your pages.
            </Text>
          </View>
        ) : null}
        {isLoading ? <ActivityIndicator color={colors.muted} style={{ marginTop: 24 }} /> : null}
        {messages.map((message) => (
          <View
            key={message.id}
            style={[styles.messageRow, message.role === 'user' && styles.userMessageRow]}
          >
            <View
              style={[
                styles.messageBubble,
                {
                  backgroundColor: message.role === 'user' ? colors.userBubble : colors.aiBubble,
                  borderColor: colors.border,
                },
              ]}
            >
              {message.content ? (
                <Text style={[styles.messageText, { color: colors.text }]}>{message.content}</Text>
              ) : (
                <ActivityIndicator size="small" color={colors.muted} />
              )}
            </View>
          </View>
        ))}
      </ScrollView>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <View
        style={[
          styles.composer,
          { paddingBottom: Math.max(insets.bottom, 12), backgroundColor: colors.bg },
        ]}
      >
        <View
          style={[styles.inputShell, { backgroundColor: colors.input, borderColor: colors.border }]}
        >
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Message Kivo AI"
            placeholderTextColor={colors.muted}
            multiline
            maxLength={12000}
            style={[styles.input, { color: colors.text }]}
          />
          <TouchableOpacity
            disabled={!input.trim() || isSending}
            onPress={sendMessage}
            style={[
              styles.sendButton,
              {
                backgroundColor:
                  input.trim() && !isSending ? (isDark ? '#eeeeee' : '#222326') : colors.userBubble,
              },
            ]}
          >
            {isSending ? (
              <ActivityIndicator size="small" color={isDark ? '#222' : '#fff'} />
            ) : (
              <Ionicons
                name="arrow-up"
                size={18}
                color={input.trim() ? (isDark ? '#222' : '#fff') : colors.muted}
              />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    height: 54,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 15, fontWeight: '600', fontFamily: Fonts.sans },
  newChatButton: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatRow: {
    minHeight: 64,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  chatIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatTitle: { fontSize: 13, fontWeight: '600', fontFamily: Fonts.sans },
  chatDate: { marginTop: 3, fontSize: 10, fontFamily: Fonts.sans },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 28,
  },
  emptyTitle: { fontSize: 16, fontWeight: '600', fontFamily: Fonts.sans },
  emptyText: { fontSize: 12, textAlign: 'center', lineHeight: 18, fontFamily: Fonts.sans },
  startButton: {
    marginTop: 9,
    paddingHorizontal: 20,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startButtonText: { color: '#fff', fontSize: 13, fontWeight: '600', fontFamily: Fonts.sans },
  chatWelcome: { alignItems: 'center', paddingTop: 48, paddingBottom: 24, gap: 10 },
  aiMark: {
    width: 50,
    height: 50,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  welcomeTitle: { fontSize: 18, fontWeight: '600', fontFamily: Fonts.sans },
  messageList: { paddingHorizontal: 16, paddingTop: 0, paddingBottom: 22, flexGrow: 1 },
  messageRow: { width: '100%', alignItems: 'flex-start', marginBottom: 12 },
  userMessageRow: { alignItems: 'flex-end' },
  messageBubble: {
    maxWidth: '88%',
    minHeight: 34,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  messageText: { fontSize: 14, lineHeight: 21, fontFamily: Fonts.sans },
  composer: { paddingHorizontal: 14, paddingTop: 8 },
  inputShell: {
    minHeight: 50,
    maxHeight: 130,
    borderWidth: 1,
    borderRadius: 18,
    paddingLeft: 14,
    paddingRight: 7,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  input: {
    flex: 1,
    maxHeight: 112,
    minHeight: 34,
    paddingTop: 8,
    paddingBottom: 6,
    fontSize: 14,
    fontFamily: Fonts.sans,
  },
  sendButton: {
    width: 34,
    height: 34,
    marginBottom: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 11,
    paddingHorizontal: 16,
    paddingVertical: 4,
    fontFamily: Fonts.sans,
  },
});
