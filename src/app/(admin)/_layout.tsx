import { Redirect, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '../../components/PrimaryButton';
import { getCurrentUser } from '../../services/authService';
import { colors, typography } from '../../theme';
import type { UserRole } from '../../types/restaurant';

export default function AdminLayout() {
  const [role, setRole] = useState<UserRole | 'guest' | 'error'>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getCurrentUser().then(user => {
      if (active) setRole(user?.role ?? 'guest');
    }).catch(() => { if (active) setRole('error'); });
    return () => { active = false; };
  }, [attempt]);

  if (role === 'guest') return <Redirect href="/(auth)/login" />;
  if (role === 'customer') return <Redirect href="/(customer)/categories" />;
  if (role === 'admin') return <Stack screenOptions={{ headerShown: false }} />;

  return (
    <SafeAreaView style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: colors.cream }}>
      {role === 'error' ? <>
        <Text style={typography.body}>Couldn’t check your admin access.</Text>
        <PrimaryButton title="Try again" onPress={() => {
          setRole(undefined);
          setAttempt(value => value + 1);
        }} />
      </> : <ActivityIndicator accessibilityLabel="Checking access" color={colors.espresso} />}
    </SafeAreaView>
  );
}
