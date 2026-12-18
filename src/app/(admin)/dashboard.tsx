import { router } from 'expo-router';
import { useAdminUpdates } from '../../hooks/useAdminUpdates';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { stages } from '../../components/OrderStatus';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SalesChart } from '../../components/SalesChart';
import { type Dashboard } from '../../services/adminService';
import { logoutUser } from '../../services/authService';
import { colors, typography } from '../../theme';
import { rand } from '../../utils/formatters';

const queue = ['pending', 'preparing', 'out_for_delivery'] as const;

export default function DashboardScreen() {
  const { data, error, refresh } = useAdminUpdates<Dashboard>('/dashboard', 30000);

  async function signOut() {
    try {
      await logoutUser();
      router.dismissTo('/');
    } catch {
      Alert.alert('Could not sign out', 'Please try again.');
    }
  }

  const today = data?.days[data.days.length - 1];
  const active = queue.reduce((sum, key) => sum + (data?.active[key] ?? 0), 0);

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.row}>
          <Text style={typography.brand}>sombr</Text>
          <Pressable accessibilityRole="button" onPress={signOut} style={styles.action}>
            <Text style={typography.label}>Sign out</Text>
          </Pressable>
        </View>
        <PrimaryButton title={data ? `Live queue   ·   ${active}   ›` : 'Live queue   ›'}
          onPress={() => router.push('/(admin)/queue')} />
        <PrimaryButton title="Manage menu" variant="secondary" onPress={() => router.push('/(admin)/menu')} />
        <PrimaryButton title="Restaurant details" variant="secondary"
          onPress={() => router.push('/(admin)/restaurant')} />
        {!!error && <>
          <Text accessibilityRole="alert" style={typography.caption}>{error}</Text>
          <PrimaryButton title="Try again" variant="secondary" onPress={refresh} />
        </>}
        {!data && !error && <ActivityIndicator color={colors.espresso} />}
        {data && today && <>
          <View style={styles.hero}>
            <Text style={[typography.label, styles.light]}>Today’s paid sales</Text>
            <Text style={[typography.headline, styles.light]}>{rand(today.salesCents)}</Text>
            <Text style={[typography.body, styles.light]}>
              {today.orders} paid {today.orders === 1 ? 'order' : 'orders'} · {active} active across all days
            </Text>
          </View>
          <SalesChart days={data.days} />
          <Text style={typography.title}>Active orders</Text>
          {queue.map(key => {
            const count = data.active[key] ?? 0;
            return (
              <Pressable key={key} style={styles.stage} accessibilityRole="button"
                onPress={() => router.push({ pathname: '/(admin)/queue', params: { status: key } })}>
                <View style={styles.row}>
                  <Text style={typography.body}>{stages[key]}</Text>
                  <Text style={typography.label}>{count}</Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.bar, { width: `${100 * count / Math.max(active, 1)}%` }]} />
                </View>
              </Pressable>
            );
          })}
          <Text style={typography.caption}>South African time · Refreshes every 30 seconds</Text>
        </>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  page: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 20, gap: 18 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  action: { minHeight: 44, justifyContent: 'center' },
  hero: { backgroundColor: colors.espresso, borderRadius: 18, padding: 20, gap: 8 },
  light: { color: colors.cream },
  stage: { gap: 6 },
  track: { backgroundColor: colors.oat, borderRadius: 5, height: 10 },
  bar: { backgroundColor: colors.mocha, height: 10, borderRadius: 5 },
});
