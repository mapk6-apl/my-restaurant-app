import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../../components/Header';
import { stages } from '../../components/OrderStatus';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useOrderUpdates } from '../../hooks/useOrderUpdates';
import { colors, typography } from '../../theme';
import type { OrderSummary } from '../../types/restaurant';
import { rand } from '../../utils/formatters';

export default function OrdersScreen() {
  const { data, error, retry } = useOrderUpdates<OrderSummary[]>('');
  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="My orders" showBack />
      <FlatList
        data={data}
        contentContainerStyle={styles.list}
        keyExtractor={order => order.id}
        ListHeaderComponent={error ? <>
          <Text accessibilityRole="alert" style={typography.caption}>{error}</Text>
          <PrimaryButton variant="secondary" title="Try again" onPress={retry} />
        </> : undefined}
        ListEmptyComponent={error ? undefined : !data ? <ActivityIndicator color={colors.espresso} /> : (
          <View style={styles.card}>
            <Text style={typography.title}>No orders yet</Text>
            <Text style={typography.caption}>Your orders will appear here after payment.</Text>
            <PrimaryButton title="Browse menu" onPress={() => router.dismissTo('/(customer)/categories')} />
          </View>
        )}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" style={styles.card}
            onPress={() => router.push({ pathname: '/(customer)/order/[id]', params: { id: item.id } })}>
            <View style={styles.row}>
              <Text style={typography.label}>#{item.id.slice(0, 8).toUpperCase()}</Text>
              <Text style={typography.label}>{rand(item.totalCents)}</Text>
            </View>
            <Text style={typography.caption}>{new Date(item.createdAt).toLocaleString('en-ZA')}</Text>
            <View style={styles.row}>
              <Text style={typography.body}>{stages[item.status]}</Text>
              <Text style={typography.label}>{item.status === 'completed' ? 'View receipt' : 'Track order'} ›</Text>
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  list: { padding: 20, gap: 16 },
  card: { backgroundColor: colors.oat, padding: 18, borderRadius: 18, gap: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
});
