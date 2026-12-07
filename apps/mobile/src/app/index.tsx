import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KivoLogo } from '@/components/kivo-logo';
import { Fonts } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function AuthScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const { user, isLoading, isGoogleSigningIn, error, signInWithGoogle, clearError } = useAuth();

  useEffect(() => {
    if (!isLoading && user) {
      router.replace('/home');
    }
  }, [isLoading, user, router]);

  const handleGoogleSignIn = async () => {
    const result = await signInWithGoogle();
    if (result.success) {
      router.replace('/home');
    }
  };

  // Theme palette aligned with web & desktop login UI
  const colors = isDark
    ? {
        bg: '#191919',
        title: '#FFFFFF',
        subtitle: '#9b9b9b',
        btnBg: '#1c1c1c',
        btnBorder: 'rgba(255, 255, 255, 0.12)',
        btnText: '#FFFFFF',
        spinner: '#9b9b9b',
        errorBg: 'rgba(239, 68, 68, 0.1)',
        errorBorder: 'rgba(239, 68, 68, 0.2)',
        errorText: '#f87171',
        footerText: '#666666',
        footerLink: '#888888',
      }
    : {
        bg: '#ffffff',
        title: '#111827',
        subtitle: '#6b7280',
        btnBg: '#ffffff',
        btnBorder: '#e5e7eb',
        btnText: '#1f2937',
        spinner: '#6b7280',
        errorBg: 'rgba(239, 68, 68, 0.1)',
        errorBorder: 'rgba(239, 68, 68, 0.2)',
        errorText: '#dc2626',
        footerText: '#6b7280',
        footerLink: '#374151',
      };

  if (isLoading || user) {
    return (
      <View style={[styles.loadingScreen, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="small" color={colors.spinner} />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 24, 48),
            paddingBottom: Math.max(insets.bottom + 24, 48),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentWrapper}>
          {/* Standalone Kivo Logo */}
          <Animated.View
            entering={FadeInDown.duration(350).delay(50)}
            style={styles.logoContainer}
          >
            <KivoLogo size={46} isDark={isDark} />
          </Animated.View>

          {/* Heading & Subtitle */}
          <Animated.View
            entering={FadeInDown.duration(350).delay(100)}
            style={styles.headerContainer}
          >
            <Text style={[styles.title, { color: colors.title }]}>Sign in to Kivo</Text>
            <Text style={[styles.subtitle, { color: colors.subtitle }]}>
              Continue with Google to access your workspace and documents.
            </Text>
          </Animated.View>

          {/* Error Alert Banner */}
          {error ? (
            <View
              style={[
                styles.errorBanner,
                {
                  backgroundColor: colors.errorBg,
                  borderColor: colors.errorBorder,
                },
              ]}
            >
              <Ionicons
                name="alert-circle-outline"
                size={16}
                color={colors.errorText}
                style={styles.errorIcon}
              />
              <Text style={[styles.errorText, { color: colors.errorText }]}>{error}</Text>
              <TouchableOpacity onPress={clearError} hitSlop={8}>
                <Text style={[styles.dismissText, { color: colors.errorText }]}>Dismiss</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Continue with Google Button */}
          <Animated.View
            entering={FadeInDown.duration(350).delay(150)}
            style={styles.actionContainer}
          >
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleGoogleSignIn}
              disabled={isGoogleSigningIn}
              style={[
                styles.googleButton,
                {
                  backgroundColor: colors.btnBg,
                  borderColor: colors.btnBorder,
                  opacity: isGoogleSigningIn ? 0.7 : 1,
                },
              ]}
            >
              {isGoogleSigningIn ? (
                <ActivityIndicator size="small" color={colors.spinner} style={styles.googleIcon} />
              ) : (
                <Image
                  source={require('@/assets/icons/google.png')}
                  style={styles.googleIcon}
                  contentFit="contain"
                />
              )}
              <Text style={[styles.googleButtonText, { color: colors.btnText }]}>
                {isGoogleSigningIn ? 'Connecting to Google...' : 'Continue with Google'}
              </Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Footer Disclaimer */}
          <Animated.View
            entering={FadeInUp.duration(350).delay(200)}
            style={styles.footerContainer}
          >
            <Text style={[styles.footerText, { color: colors.footerText }]}>
              By signing in, you agree to our{' '}
              <Text style={[styles.footerLink, { color: colors.footerLink }]} onPress={() => {}}>
                Terms of Service
              </Text>{' '}
              and{' '}
              <Text style={[styles.footerLink, { color: colors.footerLink }]} onPress={() => {}}>
                Privacy Policy
              </Text>
              .
            </Text>
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  contentWrapper: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
  },
  logoContainer: {
    marginBottom: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    letterSpacing: -0.5,
    fontFamily: Fonts.sans,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    fontFamily: Fonts.sans,
    textAlign: 'center',
  },
  errorBanner: {
    width: '100%',
    marginBottom: 24,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  errorIcon: {
    marginTop: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontFamily: Fonts.sans,
  },
  dismissText: {
    fontSize: 12,
    fontWeight: '600',
    textDecorationLine: 'underline',
    fontFamily: Fonts.sans,
    marginLeft: 4,
  },
  actionContainer: {
    width: '100%',
  },
  googleButton: {
    width: '100%',
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  googleIcon: {
    width: 20,
    height: 20,
  },
  googleButtonText: {
    fontSize: 14,
    fontWeight: '500',
    fontFamily: Fonts.sans,
  },
  footerContainer: {
    marginTop: 32,
    maxWidth: 320,
  },
  footerText: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    fontFamily: Fonts.sans,
  },
  footerLink: {
    textDecorationLine: 'underline',
  },
});
