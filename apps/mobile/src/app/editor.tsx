import {
  CodeBridge,
  CoreBridge,
  PlaceholderBridge,
  RichText,
  TenTapStartKit,
  Toolbar,
  darkEditorTheme,
  defaultEditorTheme,
  useEditorBridge,
  useEditorContent,
} from '@10play/tentap-editor';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { fetchWorkspacePage, updateWorkspacePage } from '@/services/api-client';

export default function EditorScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { pageId } = useLocalSearchParams<{ pageId?: string }>();
  const { apiToken } = useAuth();
  const [title, setTitle] = useState('Untitled');
  const [loadedPageId, setLoadedPageId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const colorScheme = useColorScheme();
  const themeKey = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[themeKey];
  const isDark = themeKey === 'dark';

  const editorTheme = useMemo(() => {
    const baseTheme = isDark ? darkEditorTheme : defaultEditorTheme;
    return {
      ...baseTheme,
      webview: {
        backgroundColor: colors.background,
        flex: 1,
      },
      webviewContainer: {
        backgroundColor: colors.background,
        flex: 1,
      },
      toolbar: {
        ...baseTheme.toolbar,
        toolbarBody: {
          ...baseTheme.toolbar.toolbarBody,
          backgroundColor: colors.toolbarBackground,
          borderTopWidth: 0,
          borderBottomWidth: 0,
          height: 48,
          minHeight: 48,
          maxHeight: 48,
          flexGrow: 0,
        },
        toolbarButton: {
          ...baseTheme.toolbar.toolbarButton,
          backgroundColor: colors.toolbarBackground,
          paddingHorizontal: 8,
          height: 48,
          minWidth: 40,
          justifyContent: 'center',
          alignItems: 'center',
        },
        iconWrapper: {
          ...baseTheme.toolbar.iconWrapper,
          backgroundColor: colors.toolbarBackground,
          borderRadius: 6,
        },
        iconWrapperActive: {
          ...baseTheme.toolbar.iconWrapperActive,
          backgroundColor: colors.toolbarActiveBackground,
        },
        icon: {
          ...baseTheme.toolbar.icon,
          tintColor: colors.toolbarIcon,
          width: 24,
          height: 24,
        },
        iconDisabled: {
          ...baseTheme.toolbar.iconDisabled,
          tintColor: colors.toolbarIconDisabled,
        },
        linkBarTheme: {
          ...baseTheme.toolbar.linkBarTheme,
          addLinkContainer: {
            ...baseTheme.toolbar.linkBarTheme.addLinkContainer,
            backgroundColor: colors.toolbarBackground,
            borderTopWidth: 0,
            borderBottomWidth: 0,
            height: 48,
          },
          linkInput: {
            ...baseTheme.toolbar.linkBarTheme.linkInput,
            backgroundColor: colors.backgroundSelected,
            color: colors.text,
            borderRadius: 6,
          },
          placeholderTextColor: colors.textPlaceholder,
          doneButton: {
            ...baseTheme.toolbar.linkBarTheme.doneButton,
            backgroundColor: colors.primary,
            borderRadius: 6,
          },
          doneButtonText: {
            ...baseTheme.toolbar.linkBarTheme.doneButtonText,
            color: colors.primaryText,
            fontWeight: '600',
          },
        },
      },
    };
  }, [colors, isDark]);

  const customCSS = useMemo(() => {
    return `
      html, body {
        background-color: ${colors.background};
        color: ${colors.text};
        margin: 0;
        padding: 0;
        width: 100%;
        min-height: 100%;
        overflow-x: hidden;
        -webkit-text-size-adjust: 100%;
      }
      .ProseMirror {
        padding: 8px 16px 24px 16px;
        min-height: 100%;
        outline: none;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        font-size: 16px;
        line-height: 1.6;
        color: ${colors.text};
        box-sizing: border-box;
        word-break: break-word;
      }
      .ProseMirror > *:first-child {
        margin-top: 0 !important;
      }
      .ProseMirror p.is-editor-empty:first-child::before {
        color: ${colors.textPlaceholder};
        content: attr(data-placeholder);
        float: left;
        height: 0;
        pointer-events: none;
      }
      h1, h2, h3, h4, h5, h6 {
        color: ${colors.text};
        font-weight: 700;
        margin-top: 1.2em;
        margin-bottom: 0.5em;
        line-height: 1.3;
      }
      blockquote {
        border-left: 4px solid ${colors.editorBlockquoteBorder};
        padding-left: 1rem;
        margin: 1rem 0;
        color: ${colors.textSecondary};
        font-style: italic;
      }
      pre {
        background-color: ${colors.editorCodeBackground};
        border-radius: 8px;
        padding: 12px 16px;
        margin: 1rem 0;
        overflow-x: auto;
      }
      code {
        background-color: ${colors.editorCodeBackground};
        border-radius: 4px;
        padding: 2px 6px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.9em;
      }
      ul, ol {
        padding-left: 1.5rem;
      }
      li {
        margin-bottom: 0.35em;
      }
    `;
  }, [colors]);

  const editor = useEditorBridge({
    autofocus: true,
    avoidIosKeyboard: true,
    initialContent: '<p></p>',
    theme: editorTheme,
    bridgeExtensions: [
      ...TenTapStartKit,
      PlaceholderBridge.configureExtension({
        placeholder: 'Start writing your document...',
      }),
      CodeBridge.configureCSS(`
        pre, code {
          background-color: ${colors.editorCodeBackground};
          color: ${colors.text};
        }
      `),
      CoreBridge.configureCSS(customCSS),
    ],
  });

  const editorContent = useEditorContent(editor, { type: 'html', debounceInterval: 250 });

  useEffect(() => {
    if (!pageId || !apiToken) return;
    let active = true;
    fetchWorkspacePage(apiToken, pageId)
      .then((page) => {
        if (!active) return;
        setTitle(page.title || 'Untitled');
        editor.setContent(page.content || '<p></p>');
        setLoadedPageId(page.id);
      })
      .catch((error: unknown) => {
        if (active) setSaveState('error');
        console.error('[Mobile] Could not load page:', error);
      });
    return () => {
      active = false;
    };
  }, [pageId, apiToken, editor]);

  useEffect(() => {
    if (!pageId || !apiToken || loadedPageId !== pageId) return;
    const timer = setTimeout(async () => {
      setSaveState('saving');
      try {
        await updateWorkspacePage(apiToken, pageId, { title });
        setSaveState('saved');
      } catch (error) {
        setSaveState('error');
        console.error('[Mobile] Could not save page title:', error);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [title, pageId, apiToken, loadedPageId]);

  useEffect(() => {
    if (!pageId || !apiToken || loadedPageId !== pageId || editorContent === undefined) return;
    const timer = setTimeout(async () => {
      setSaveState('saving');
      try {
        await updateWorkspacePage(apiToken, pageId, { content: editorContent });
        setSaveState('saved');
      } catch (error) {
        setSaveState('error');
        console.error('[Mobile] Could not save page content:', error);
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [editorContent, pageId, apiToken, loadedPageId]);

  useEffect(() => {
    editor.injectCSS?.(customCSS);
  }, [customCSS, editor]);

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top Header Bar */}
      <View
        style={[
          styles.headerBar,
          {
            backgroundColor: colors.toolbarBackground,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.replace('/home')}
          style={styles.headerButton}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.titleField}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Untitled"
            placeholderTextColor={colors.textPlaceholder}
            style={[styles.headerTitle, { color: colors.text }]}
            numberOfLines={1}
            selectTextOnFocus
          />
          <Text
            style={[
              styles.saveIndicator,
              { color: saveState === 'error' ? '#ef4444' : colors.textSecondary },
            ]}
          >
            {saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Save failed' : 'Saved'}
          </Text>
        </View>

        <View style={styles.headerTrailingSpace} />
      </View>

      <View style={styles.editorContainer}>
        <RichText editor={editor} style={styles.editor} />
      </View>

      <KeyboardStickyView offset={{ closed: 0, opened: 0 }}>
        <View
          style={[
            styles.toolbarContainer,
            {
              backgroundColor: colors.toolbarBackground,
            },
          ]}
        >
          <Toolbar editor={editor} hidden={false} />
        </View>
      </KeyboardStickyView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  headerBar: {
    height: 48,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  headerButton: {
    padding: 6,
    borderRadius: 8,
  },
  headerTitle: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 0,
    fontSize: 14,
    fontWeight: '600',
  },
  titleField: { flex: 1, minWidth: 0 },
  saveIndicator: { fontSize: 9, marginTop: -1 },
  headerTrailingSpace: { width: 34 },
  editorContainer: {
    flex: 1,
    width: '100%',
    overflow: 'hidden',
  },
  editor: {
    flex: 1,
    width: '100%',
    backgroundColor: 'transparent',
  },
  toolbarContainer: {
    width: '100%',
    height: 48,
    overflow: 'hidden',
  },
});
