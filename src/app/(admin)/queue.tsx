import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../../components/Header';
import { stages } from '../../components/OrderStatus';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAdminUpdates } from '../../hooks/useAdminUpdates';
import { adminRequest } from '../../services/adminService';
import { colors, typography } from '../../theme';
import { rand } from '../../utils/formatters';

const actions = {
  pending: { next: 'preparing', label: 'Start preparing' },
  preparing: { next: 'out_for_delivery', label: 'Mark out for delivery' },
  out_for_delivery: { next: 'completed', label: 'Mark completed' },
};
type Status = keyof typeof actions;
const filters = ['all', 'pending', 'preparing', 'out_for_delivery'] as const;

type Ticket = {
  id: string;
  status: Status;
  createdAt: string;
  contactName: string;
  contactPhone: string;
  deliveryAddress: string;
  totalCents: number;
  items: { id: string; name: string; quantity: number; options: string }[];
};

export default function QueueScreen() {
  const { status } = useLocalSearchParams<{ status?: string }>();
  const [filter, setFilter] = useState(filters.find(key => key === status) ?? 'all');
  const [expanded, setExpanded] = useState('');
  const [saving, setSaving] = useState('');
  const { data, error, refresh } = useAdminUpdates<Ticket[]>('/orders', 10000);
  const tickets = data?.filter(ticket => filter === 'all' || filter === ticket.status);

  async function advance(ticket: Ticket) {
    if (saving) return;
    setSaving(ticket.id);
    try {
      await adminRequest('/orders/' + ticket.id, {
        method: 'PATCH',
        body: JSON.stringify({ status: actions[ticket.status].next }),
      });
      setExpanded('');
    } catch (reason) {
      Alert.alert('Could not update order', reason instanceof Error ? reason.message : 'Please try again.');
    } finally {
      refresh();
      setSaving('');
    }
  }

  function update(ticket: Ticket) {
    if (ticket.status !== 'out_for_delivery') return advance(ticket);
    Alert.alert('Complete this order?', 'Confirm delivery to ' + ticket.contactName + '.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Complete', onPress: () => advance(ticket) },
    ]);
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="Live queue" showBack />
      <View style={styles.controls}>
        <Text style={typography.caption}>Oldest first · Updates every 10 seconds</Text>
        <View style={styles.filters}>
          {filters.map(key => (
            <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: filter === key }}
              onPress={() => { setFilter(key); setExpanded(''); }}
              style={[styles.chip, filter === key && styles.selected]}>
              <Text style={[typography.label, filter === key && styles.light]}>
                {key === 'all' ? 'All' : key === 'out_for_delivery' ? 'Out' : stages[key]}
              </Text>
            </Pressable>
          ))}
        </View>
        {!!error && <>
          <Text accessibilityRole="alert" style={typography.caption}>{error}</Text>
          <PrimaryButton title="Try again" variant="secondary" onPress={refresh} />
        </>}
      </View>
      <FlatList
        data={tickets}
        contentContainerStyle={styles.list}
        keyExtractor={ticket => ticket.id}
        ListEmptyComponent={error ? undefined : !data ? <ActivityIndicator color={colors.espresso} /> :
          <Text style={typography.body}>{data.length ? 'No orders in this stage.' : 'No active orders.'}</Text>}
        renderItem={({ item }) => {
          const open = expanded === item.id;
          return (
            <View style={styles.ticket}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
                onPress={() => setExpanded(open ? '' : item.id)} style={styles.summary}>
                <View style={styles.row}>
                  <Text style={typography.label}>#{item.id.slice(0, 8).toUpperCase()}</Text>
                  <Text style={typography.label}>{stages[item.status]} {open ? '−' : '+'}</Text>
                </View>
                <Text style={typography.body}>{item.contactName}</Text>
                <View style={styles.row}>
                  <Text style={typography.caption}>{new Date(item.createdAt).toLocaleString('en-ZA')}</Text>
                  <Text style={typography.label}>{rand(item.totalCents)}</Text>
                </View>
              </Pressable>
              {open && (
                <View style={styles.details}>
                  {item.items.map(line => (
                    <View key={line.id}>
                      <Text style={typography.body}>{line.quantity} × {line.name}</Text>
                      {!!line.options && <Text style={typography.caption}>{line.options}</Text>}
                    </View>
                  ))}
                  <Text style={typography.label}>Delivery</Text>
                  <Text style={typography.body}>{item.deliveryAddress}{'\n'}{item.contactPhone}</Text>
                  <PrimaryButton title={actions[item.status].label} disabled={!!saving || !!error}
                    isLoading={saving === item.id} onPress={() => update(item)} />
                </View>
              )}
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  controls: { padding: 18, gap: 14 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexGrow: 1, backgroundColor: colors.oat, paddingHorizontal: 10, minHeight: 44,
    borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.espresso },
  light: { color: colors.cream },
  list: { paddingHorizontal: 18, paddingBottom: 24, gap: 12 },
  ticket: { backgroundColor: colors.oat, borderRadius: 16 },
  summary: { padding: 16, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  details: { padding: 16, borderTopWidth: 1, borderColor: colors.latte, gap: 12 },
});
