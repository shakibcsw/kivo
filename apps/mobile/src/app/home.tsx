import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Appearance,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Fonts } from '@/constants/theme';
import { PageIcon } from '@/components/page-icon';
import { useAuth } from '@/context/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { fetchWorkspacePages, type MobilePage } from '@/services/api-client';

type FlatPage = { page: MobilePage; depth: number };

function flattenPages(
  pages: MobilePage[],
  expandedPages: Record<string, boolean>,
  depth = 0,
  expandAll = false
): FlatPage[] {
  return pages.flatMap((page) => [
    { page, depth },
    ...(expandAll || expandedPages[page.id]
      ? flattenPages(page.children ?? [], expandedPages, depth + 1, expandAll)
      : []),
  ]);
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { user, apiToken, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<'home' | 'chat'>('home');
  const [pages, setPages] = useState<MobilePage[]>([]);
  const [expandedPages, setExpandedPages] = useState<Record<string, boolean>>({});
  const [isLoadingPages, setIsLoadingPages] = useState(true);
  const [isRefreshingPages, setIsRefreshingPages] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const searchInputRef = useRef<TextInput>(null);

  const colors = isDark
    ? {
        bg: '#111214',
        surface: '#1c1e21',
        surfaceHover: '#25272b',
        border: 'rgba(255,255,255,0.08)',
        title: '#f5f5f5',
        subtitle: '#a0a3a8',
        muted: '#777b82',
        active: '#303237',
        activeText: '#ffffff',
        iconBg: '#292b30',
        bottom: 'rgba(25,26,29,0.97)',
        avatarBg: '#3c3f45',
      }
    : {
        bg: '#f7f7f5',
        surface: '#ffffff',
        surfaceHover: '#f0f0ee',
        border: 'rgba(0,0,0,0.08)',
        title: '#202124',
        subtitle: '#64676d',
        muted: '#8a8d91',
        active: '#e9e9e7',
        activeText: '#202124',
        iconBg: '#f0f0ee',
        bottom: 'rgba(255,255,255,0.97)',
        avatarBg: '#e3e4e7',
      };

  const displayName = user?.name || user?.givenName || 'Kivo User';
  const displayEmail = user?.email || '';

  const handleRefreshPages = async () => {
    if (!apiToken) {
      setErrorMessage('Your workspace session is unavailable. Please sign in again.');
      return;
    }
    setIsRefreshingPages(true);
    setErrorMessage(null);
    try {
      setPages(await fetchWorkspacePages(apiToken));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not load your pages.');
    } finally {
      setIsRefreshingPages(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (!apiToken) {
        setIsLoadingPages(false);
        setErrorMessage('Your workspace session is unavailable. Please sign in again.');
        return;
      }
      let isActive = true;
      setIsLoadingPages(true);
      setErrorMessage(null);
      fetchWorkspacePages(apiToken)
        .then((result) => {
          if (isActive) setPages(result);
        })
        .catch((error: unknown) => {
          if (isActive) {
            setErrorMessage(error instanceof Error ? error.message : 'Could not load your pages.');
          }
        })
        .finally(() => {
          if (isActive) setIsLoadingPages(false);
        });
      return () => {
        isActive = false;
      };
    }, [apiToken])
  );

  const flatPages = useMemo(
    () => flattenPages(pages, expandedPages, 0, Boolean(searchQuery.trim())),
    [pages, expandedPages, searchQuery]
  );
  const filteredPages = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (!query) return flatPages;
    return flatPages.filter(({ page }) => page.title.toLocaleLowerCase().includes(query));
  }, [flatPages, searchQuery]);

  const handleLogout = () => {
    setIsProfileMenuOpen(false);
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => void signOut().then(() => router.replace('/')),
      },
    ]);
  };

  const toggleTheme = () => {
    Appearance.setColorScheme(isDark ? 'light' : 'dark');
  };

  const handleOpenSearch = () => {
    if (isSearchOpen) {
      setIsSearchOpen(false);
      setSearchQuery('');
      return;
    }
    setIsSearchOpen(true);
    setTimeout(() => searchInputRef.current?.focus(), 100);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => setIsProfileMenuOpen(true)}
          activeOpacity={0.75}
          style={styles.profileButton}
          accessibilityLabel="Open account menu"
        >
          {user?.photo ? (
            <Image source={{ uri: user.photo }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View
              style={[styles.avatar, styles.avatarFallback, { backgroundColor: colors.avatarBg }]}
            >
              <Text style={[styles.avatarLetter, { color: colors.title }]}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.profileText}>
            <Text numberOfLines={1} style={[styles.profileName, { color: colors.title }]}>
              {displayName}
            </Text>
            {displayEmail ? (
              <Text numberOfLines={1} style={[styles.profileEmail, { color: colors.muted }]}>
                {displayEmail}
              </Text>
            ) : null}
          </View>
        </TouchableOpacity>

        <View style={styles.tabs}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setActiveTab('home')}
            style={[styles.tabButton, activeTab === 'home' && { backgroundColor: colors.active }]}
          >
            <Ionicons
              name="home-outline"
              size={15}
              color={activeTab === 'home' ? colors.activeText : colors.muted}
            />
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'home' ? colors.activeText : colors.muted },
              ]}
            >
              Home
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              setActiveTab('chat');
              router.push('/chat');
            }}
            style={[styles.tabButton, activeTab === 'chat' && { backgroundColor: colors.active }]}
          >
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={15}
              color={activeTab === 'chat' ? colors.activeText : colors.muted}
            />
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 'chat' ? colors.activeText : colors.muted },
              ]}
            >
              Chat
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {isSearchOpen && (
        <View
          style={[
            styles.searchBar,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.muted} />
          <TextInput
            ref={searchInputRef}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search your pages"
            placeholderTextColor={colors.muted}
            style={[styles.searchInput, { color: colors.title }]}
            returnKeyType="search"
          />
          <TouchableOpacity onPress={handleOpenSearch} hitSlop={8}>
            <Ionicons name="close" size={18} color={colors.muted} />
          </TouchableOpacity>
        </View>
      )}

      {isSearchOpen ? (
        <View style={styles.listHeading}>
          <Text style={[styles.sectionTitle, { color: colors.title }]}>Search results</Text>
          <Text style={[styles.sectionSubtitle, { color: colors.muted }]}>
            {filteredPages.length} {filteredPages.length === 1 ? 'page' : 'pages'}
          </Text>
        </View>
      ) : null}

      {errorMessage ? (
        <View
          style={[
            styles.errorBanner,
            { borderColor: colors.border, backgroundColor: colors.surface },
          ]}
        >
          <Ionicons name="alert-circle-outline" size={17} color={isDark ? '#f87171' : '#dc2626'} />
          <Text style={[styles.errorText, { color: colors.subtitle }]}>{errorMessage}</Text>
          <TouchableOpacity onPress={() => router.replace('/')}>
            <Text style={[styles.signInText, { color: colors.title }]}>Sign in</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={[styles.pageList, { paddingBottom: insets.bottom + 106 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        alwaysBounceVertical
        refreshControl={
          <RefreshControl
            refreshing={isRefreshingPages}
            onRefresh={handleRefreshPages}
            tintColor={colors.muted}
            colors={[colors.muted]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        {isLoadingPages ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="small" color={colors.subtitle} />
            <Text style={[styles.emptyText, { color: colors.muted }]}>Loading pages…</Text>
          </View>
        ) : filteredPages.length ? (
          filteredPages.map(({ page, depth }) => {
            const hasChildren = Boolean(page.children?.length);
            const isExpanded = expandedPages[page.id] ?? false;
            const pageIconContent = <PageIcon icon={page.icon} size={17} color={colors.subtitle} />;
            return (
              <React.Fragment key={page.id}>
                <TouchableOpacity
                  activeOpacity={0.72}
                  onPress={() => router.push({ pathname: '/editor', params: { pageId: page.id } })}
                  style={[styles.pageRow, { marginLeft: Math.min(depth, 3) * 14 }]}
                >
                  {!isSearchOpen ? (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityLabel={`${isExpanded ? 'Collapse' : 'Expand'} ${page.title || 'Untitled'} subpages`}
                      onPress={(event) => {
                        event.stopPropagation();
                        setExpandedPages((current) => ({
                          ...current,
                          [page.id]: !isExpanded,
                        }));
                      }}
                      style={styles.pageIcon}
                    >
                      {isExpanded ? (
                        <Ionicons name="chevron-down" size={17} color={colors.muted} />
                      ) : (
                        pageIconContent
                      )}
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.pageIcon}>{pageIconContent}</View>
                  )}
                  <Text numberOfLines={1} style={[styles.pageTitle, { color: colors.title }]}>
                    {page.title || 'Untitled'}
                  </Text>
                </TouchableOpacity>
                {!isSearchOpen && isExpanded && !hasChildren ? (
                  <Text
                    style={[
                      styles.noPagesInside,
                      { marginLeft: Math.min(depth + 1, 3) * 14 + 24, color: colors.muted },
                    ]}
                  >
                    No pages inside
                  </Text>
                ) : null}
              </React.Fragment>
            );
          })
        ) : (
          <View style={styles.centerState}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.surface }]}>
              <Ionicons
                name={isSearchOpen ? 'search-outline' : 'document-text-outline'}
                size={24}
                color={colors.muted}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.title }]}>
              {isSearchOpen ? 'No pages found' : 'No pages yet'}
            </Text>
            <Text style={[styles.emptyText, { color: colors.muted }]}>
              {isSearchOpen
                ? 'Try a different search.'
                : 'Create a page to start building your workspace.'}
            </Text>
          </View>
        )}
      </ScrollView>

      <View style={[styles.bottomDock, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TouchableOpacity
          activeOpacity={0.78}
          onPress={handleOpenSearch}
          style={[styles.searchButton, { backgroundColor: colors.surface }]}
          accessibilityLabel="Search pages"
        >
          <Ionicons
            name={isSearchOpen ? 'close' : 'search-outline'}
            size={20}
            color={colors.title}
          />
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => router.push({ pathname: '/chat', params: { new: '1' } })}
          style={[
            styles.askButton,
            {
              backgroundColor: isDark ? '#2a2c30' : '#222326',
            },
          ]}
          accessibilityLabel="Ask AI"
        >
          <View style={styles.askAvatarShell}>
            <Image
              source={require('../../assets/icons/ai-avatar-centered.png')}
              style={styles.askAvatar}
              contentFit="contain"
            />
          </View>
          <Text style={styles.askButtonText}>Ask AI</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={isProfileMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsProfileMenuOpen(false)}
      >
        <Pressable style={styles.menuBackdrop} onPress={() => setIsProfileMenuOpen(false)}>
          <Pressable
            style={[styles.profileMenu, { backgroundColor: colors.surface, top: insets.top + 56 }]}
            onPress={(event) => event.stopPropagation()}
          >
            <TouchableOpacity
              style={styles.menuAccount}
              onPress={() => {
                setIsProfileMenuOpen(false);
                Alert.alert('Account', displayEmail || displayName);
              }}
            >
              <Ionicons name="person-circle-outline" size={20} color={colors.subtitle} />
              <View style={styles.menuAccountText}>
                <Text style={[styles.menuLabel, { color: colors.title }]}>Account</Text>
                <Text numberOfLines={1} style={[styles.menuDetail, { color: colors.muted }]}>
                  {displayEmail || displayName}
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.themeOption} onPress={toggleTheme}>
              <View style={styles.themeLabel}>
                <Ionicons
                  name={isDark ? 'sunny-outline' : 'moon-outline'}
                  size={17}
                  color={colors.subtitle}
                />
                <Text style={[styles.menuLabel, { color: colors.title }]}>Theme</Text>
              </View>
              <Text style={[styles.menuDetail, { color: colors.muted }]}>
                {isDark ? 'Dark' : 'Light'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.signOutOption} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={18} color={isDark ? '#f87171' : '#dc2626'} />
              <Text style={[styles.menuLabel, { color: isDark ? '#f87171' : '#dc2626' }]}>
                Sign out
              </Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  mainScroll: { flex: 1 },
  header: {
    minHeight: 74,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  profileButton: { flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1, minWidth: 0 },
  avatar: { width: 38, height: 38, borderRadius: 19 },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  avatarLetter: { fontSize: 15, fontWeight: '600', fontFamily: Fonts.sans },
  profileText: { flex: 1, minWidth: 0, gap: 2 },
  profileName: { fontSize: 13, fontWeight: '600', fontFamily: Fonts.sans },
  profileEmail: { fontSize: 10, fontFamily: Fonts.sans },
  tabs: { flexDirection: 'row', padding: 0, gap: 2 },
  tabButton: {
    minHeight: 34,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 9,
  },
  tabText: { fontSize: 11, fontWeight: '600', fontFamily: Fonts.sans },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 18,
    marginTop: 14,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: Fonts.sans, paddingVertical: 0 },
  listHeading: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 19, fontWeight: '700', letterSpacing: -0.2, fontFamily: Fonts.sans },
  sectionSubtitle: { marginTop: 3, fontSize: 12, fontFamily: Fonts.sans },
  pageList: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 0, gap: 2 },
  pageRow: {
    minHeight: 46,
    paddingHorizontal: 4,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pageIcon: {
    width: 24,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: { flex: 1, fontSize: 14, fontWeight: '500', fontFamily: Fonts.sans },
  noPagesInside: {
    minHeight: 28,
    paddingVertical: 5,
    fontSize: 12,
    fontStyle: 'italic',
    fontFamily: Fonts.sans,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingBottom: 58,
    gap: 9,
  },
  emptyIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  emptyTitle: { fontSize: 16, fontWeight: '600', fontFamily: Fonts.sans },
  emptyText: { textAlign: 'center', fontSize: 12, lineHeight: 18, fontFamily: Fonts.sans },
  errorBanner: {
    marginHorizontal: 18,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: { flex: 1, fontSize: 11, fontFamily: Fonts.sans },
  signInText: { fontSize: 11, fontWeight: '600', fontFamily: Fonts.sans },
  bottomDock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 18,
    paddingTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  askButton: {
    height: 48,
    flex: 1,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 14,
    gap: 9,
  },
  askAvatar: {
    width: 30,
    height: 30,
  },
  askAvatarShell: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  askButtonText: { color: '#fff', fontSize: 14, fontWeight: '600', fontFamily: Fonts.sans },
  menuBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.12)' },
  profileMenu: {
    position: 'absolute',
    left: 16,
    width: 260,
    padding: 12,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  menuAccount: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 6 },
  menuAccountText: { flex: 1, gap: 2 },
  menuLabel: { fontSize: 13, fontWeight: '600', fontFamily: Fonts.sans },
  menuDetail: { fontSize: 12, fontFamily: Fonts.sans },
  themeOption: {
    minHeight: 38,
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  themeLabel: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  signOutOption: {
    marginTop: 6,
    paddingHorizontal: 6,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
});
