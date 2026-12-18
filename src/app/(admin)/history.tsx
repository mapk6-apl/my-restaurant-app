import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../../components/Header';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAdminUpdates } from '../../hooks/useAdminUpdates';
import { colors, typography } from '../../theme';
import type { Order } from '../../types/restaurant';
import { rand } from '../../utils/formatters';

type Receipt = Order & { contactName: string; contactPhone: string };
type Results = { orders: Receipt[]; hasMore: boolean };
const periods = [[0, 'All time'], [1, 'Today'], [7, '7 days'], [30, '30 days']] as const;
const placed = new Intl.DateTimeFormat('en-ZA', {
  timeZone: 'Africa/Johannesburg', dateStyle: 'medium', timeStyle: 'short',
});

export default function HistoryScreen() {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [days, setDays] = useState(0);
  const [page, setPage] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(input.trim().replace(/^#/, ''));
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [input]);

  const path = `/history?days=${days}&page=${page}&search=${encodeURIComponent(search)}`;
  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="Order history" showBack />
      <View style={styles.filters}>
        <TextInput accessibilityLabel="Search completed orders" placeholder="Order ID, customer or phone"
          placeholderTextColor={colors.mocha} value={input} onChangeText={setInput}
          autoCorrect={false} maxLength={100} clearButtonMode="while-editing" style={styles.search} />
        <View style={styles.row}>
          {periods.map(([value, label]) => (
            <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: days === value }}
              onPress={() => { setDays(value); setPage(0); }}
              style={[styles.chip, days === value && styles.selected]}>
              <Text style={[typography.label, days === value && { color: colors.cream }]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <HistoryPage key={path} path={path} page={page} changePage={setPage} />
    </SafeAreaView>
  );
}

function HistoryPage({ path, page, changePage }: { path: string; page: number; changePage: (page: number) => void }) {
  const { data, error, refresh } = useAdminUpdates<Results>(path, 60000);
  const [expanded, setExpanded] = useState('');
  return (
    <FlatList data={data?.orders} keyExtractor={item => item.id} contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      ListHeaderComponent={error ? <>
        <Text accessibilityRole="alert" style={typography.caption}>{error}</Text>
        <PrimaryButton title="Try again" variant="secondary" onPress={refresh} />
      </> : undefined}
      ListEmptyComponent={error ? undefined : data ? (
        <Text style={typography.body}>No completed orders match these filters.</Text>
      ) : <ActivityIndicator accessibilityLabel="Loading orders" color={colors.espresso} />}
      renderItem={({ item }) => {
        const open = expanded === item.id;
        return (
          <View style={styles.card}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
              style={styles.details} onPress={() => setExpanded(open ? '' : item.id)}>
              <View style={styles.row}>
                <Text style={typography.label}>#{item.id.slice(0, 8).toUpperCase()} · Paid</Text>
                <Text style={typography.label}>{rand(item.totalCents)}</Text>
              </View>
              <Text style={typography.body}>{item.contactName}</Text>
              <Text style={typography.caption}>Placed {placed.format(new Date(item.createdAt))}</Text>
              <Text style={typography.label}>{open ? 'Hide receipt −' : 'View receipt +'}</Text>
            </Pressable>
            {open && <View style={styles.receipt}>
              <Text selectable style={typography.body}>{item.contactPhone}</Text>
              <Text selectable style={typography.body}>{item.deliveryAddress}</Text>
              {item.items.map(line => (
                <View key={line.id}>
                  <View style={styles.row}>
                    <Text style={typography.label}>{line.quantity} × {line.name}</Text>
                    <Text style={typography.label}>{rand(line.totalCents)}</Text>
                  </View>
                  {!!line.options && <Text style={typography.caption}>{line.options}</Text>}
                </View>
              ))}
              <View style={styles.row}>
                <Text style={typography.body}>Subtotal</Text>
                <Text style={typography.body}>{rand(item.subtotalCents)}</Text>
              </View>
              <View style={styles.row}>
                <Text style={typography.body}>Delivery</Text>
                <Text style={typography.body}>{item.deliveryFeeCents ? rand(item.deliveryFeeCents) : 'Free'}</Text>
              </View>
              <View style={styles.row}>
                <Text style={typography.label}>Total paid</Text>
                <Text style={typography.label}>{rand(item.totalCents)}</Text>
              </View>
            </View>}
          </View>
        );
      }}
      ListFooterComponent={<View style={styles.details}>
        {page > 0 && <PrimaryButton variant="secondary" title="Newer orders" onPress={() => changePage(page - 1)} />}
        {data?.hasMore && <PrimaryButton title="Older orders" onPress={() => changePage(page + 1)} />}
      </View>}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  filters: { padding: 16, gap: 12 },
  search: { ...typography.body, borderWidth: 1, borderColor: colors.latte, borderRadius: 24, paddingHorizontal: 16, minHeight: 48 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  chip: { flexGrow: 1, paddingHorizontal: 10, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: colors.oat },
  selected: { backgroundColor: colors.espresso },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  card: { backgroundColor: colors.oat, padding: 18, borderRadius: 18, gap: 14 },
  details: { gap: 8 },
  receipt: { borderTopWidth: 1, borderColor: colors.latte, paddingTop: 12, gap: 10 },
});
