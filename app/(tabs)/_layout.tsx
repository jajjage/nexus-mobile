import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/hooks/useAuth';
import { Redirect, Tabs, useSegments } from 'expo-router';
import { Briefcase, Home, Trophy, User } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useClientOnlyValue } from '@/components/useClientOnlyValue';
import { WhatsAppFAB } from '@/components/WhatsAppFAB';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { isAuthenticated, isLoading, isSessionExpired, user, isLocalBiometricSetup } = useAuth();
  const { colors, isDark } = useTheme();
  const isReseller = user?.role === 'reseller';
  const segments = useSegments();
  const activeTabColor = colors.primary;
  const inactiveTabColor = isDark ? '#A4A9AC' : '#596164';
  
  // Hide tab bar when on profile sub-screens (not the index)
  const isProfileSubScreen = segments.length > 2 && segments[1] === 'profile';

  // Show loading while checking auth
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isSessionExpired) {
    return <Redirect href="/session-expired" />;
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    console.log('[TabLayout] Not authenticated, redirecting to login');
    return <Redirect href="/(auth)/login" />;
  }

  // Redirect to setup if incomplete
  // Also check isLocalBiometricSetup to ensure biometric is configured on THIS device
  if (user && (!user.hasPin || !user.hasPasscode || !isLocalBiometricSetup)) {
    console.log('[TabLayout] User incomplete setup, redirecting to setup:', JSON.stringify({
      hasPin: user.hasPin,
      hasPasscode: user.hasPasscode,
      isLocalBiometricSetup,
      userId: user.userId
    }, null, 2));
    return <Redirect href="/(setup)" />;
  }

  console.log('[TabLayout] User setup complete, rendering tabs');

  return (
    <>
      <Tabs
        key={isReseller ? 'reseller' : 'user'}
        screenOptions={{
          tabBarActiveTintColor: activeTabColor,
          tabBarInactiveTintColor: inactiveTabColor,
          tabBarStyle: isProfileSubScreen ? { display: 'none' } : {
            backgroundColor: isDark ? colors.background : '#F9FAFB',
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: isDark ? '#34383A' : '#D8DDE0',
            height: 64 + insets.bottom,
            paddingTop: 8,
            paddingBottom: 8 + insets.bottom,
            elevation: 0,
            shadowOpacity: 0,
          },
          tabBarItemStyle: { paddingTop: 1 },
          tabBarLabelPosition: 'below-icon',
          tabBarLabelStyle: {
            fontSize: 10,
            lineHeight: 13,
            marginTop: 2,
          },
          tabBarHideOnKeyboard: true,
          headerShown: useClientOnlyValue(false, false),
        }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarAccessibilityLabel: 'Home tab',
          tabBarLabel: ({ focused, color }) => (
            <Text style={[styles.tabLabel, { color, fontWeight: focused ? '700' : '500' }]}>Home</Text>
          ),
          tabBarIcon: ({ color, focused }) => (
            <Home size={22} color={color} strokeWidth={focused ? 2.2 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="agent"
        options={{
          title: 'Agent',
          tabBarAccessibilityLabel: 'Agent tab',
          tabBarLabel: ({ focused, color }) => (
            <Text style={[styles.tabLabel, { color, fontWeight: focused ? '700' : '500' }]}>Agent</Text>
          ),
          tabBarIcon: ({ color, focused }) => (
            <Briefcase size={22} color={color} strokeWidth={focused ? 2.2 : 1.8} />
          ),
        }}
      />
      
      {/* Reseller Hub Tab */}
      <Tabs.Screen
        name="reseller"
        options={{
          title: 'Reseller',
          href: isReseller ? '/reseller' : null,
          tabBarAccessibilityLabel: 'Reseller tab',
          tabBarLabel: ({ focused, color }) => (
            <Text style={[styles.tabLabel, { color, fontWeight: focused ? '700' : '500' }]}>Reseller</Text>
          ),
          tabBarIcon: ({ color, focused }) => (
            <Briefcase size={22} color={color} strokeWidth={focused ? 2.2 : 1.8} />
          ),
          tabBarItemStyle: { display: isReseller ? 'flex' : 'none' },
          headerShown: false,
        }}
      />

      <Tabs.Screen
        name="rewards"
        options={{
          title: 'Rewards',
          tabBarAccessibilityLabel: 'Rewards tab',
          tabBarLabel: ({ focused, color }) => (
            <Text style={[styles.tabLabel, { color, fontWeight: focused ? '700' : '500' }]}>Rewards</Text>
          ),
          tabBarIcon: ({ color, focused }) => (
            <Trophy size={22} color={color} strokeWidth={focused ? 2.2 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarAccessibilityLabel: 'Profile tab',
          tabBarLabel: ({ focused, color }) => (
            <Text style={[styles.tabLabel, { color, fontWeight: focused ? '700' : '500' }]}>Profile</Text>
          ),
          tabBarIcon: ({ color, focused }) => (
            <User size={22} color={color} strokeWidth={focused ? 2.2 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="referral"
        options={{
          href: null,
        }}
      />
      {/* Hide the old 'two' tab */}
      <Tabs.Screen
        name="two"
        options={{
          href: null,
        }}
      />
    </Tabs>
    <WhatsAppFAB />
    </>
  );
}

const styles = StyleSheet.create({
  tabLabel: {
    fontSize: 10,
    lineHeight: 13,
  },
});

