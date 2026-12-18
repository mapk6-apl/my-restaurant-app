import { useLogout } from '../../hooks/useLogout';
import { CustomerContext } from '../../store/customerContext';
import { useCart } from '../../store/store';
import { lineTotal } from '../../store/slices/cartSlice';
import { rand } from '../../utils/formatters';
import { useRouter } from 'expo-router';
import { useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FoodCard } from '../../components/FoodCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { api } from '../../services/api';
import { colors, typography } from '../../theme';
import type { MenuItem, Restaurant } from '../../types/restaurant';

const filters = ['All', 'Coffee', 'Food', 'Iced'];

export default function MenuScreen() {
  const router = useRouter();
  const { logout, loggingOut, showWelcome } = useLogout();
  const user = useContext(CustomerContext)?.user;
  const cart = useCart();
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = cart.reduce((sum, line) => sum + lineTotal(line), 0);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    api<MenuItem[]>('/menu')
      .then(menu => {
        if (!active) return;
        setItems(menu);
      })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  function retry() {
    setLoading(true);
    setFailed(false);
    setAttempt(value => value + 1);
  }

  async function showRestaurant() {
    try {
      const shop = await api<Restaurant | null>('/restaurant');
      if (!shop) return Alert.alert('Sombr', 'Restaurant details haven’t been added yet.');
      Alert.alert(shop.name, [
        shop.address, shop.openingHours, shop.phone,
        shop.deliveryFeeCents ? 'Delivery · ' + rand(shop.deliveryFeeCents) : 'Free delivery',
      ].join('\n\n'));
    } catch {
      Alert.alert('Couldn’t load restaurant details', 'Please try again.');
    }
  }

  function handleAccount() {
    if (user) router.push('/(customer)/profile');
    else router.replace('/(auth)/login');
  }

  const query = search.trim().toLowerCase();
  const visible = items.filter(item => {
    const matches = category === 'All' || category === item.category ||
      (category === 'Iced' && /^iced /i.test(item.name));
    return matches && item.name.toLowerCase().includes(query);
  });

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to welcome"
          onPress={showWelcome} style={styles.back}>
          <Text style={typography.title}>←</Text>
        </Pressable>
        {user && (
          <Pressable accessibilityRole="button" style={styles.action} disabled={loggingOut} onPress={logout}>
            <Text style={typography.label}>Log out</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" style={styles.action} onPress={showRestaurant}>
          <Text style={typography.label}>Restaurant info</Text>
        </Pressable>
        {user && (
          <Pressable accessibilityRole="button" style={[styles.action, { marginRight: 20 }]}
            onPress={() => router.push('/(customer)/orders')}>
            <Text style={typography.label}>My orders</Text>
          </Pressable>
        )}
      </View>
      <FlatList
        data={visible}
        numColumns={2}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => <FoodCard item={item} />}
        contentContainerStyle={styles.content}
        columnWrapperStyle={styles.cards}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.row}>
              <Text style={typography.caption}>{user ? `Hello, ${user.name}` : 'Browse the menu'}</Text>
              <Pressable accessibilityRole="button" onPress={handleAccount} style={styles.action}>
                <Text style={typography.label}>{user ? 'My profile' : 'Sign in'}</Text>
              </Pressable>
            </View>
            <Text style={typography.headline}>{'What would you\nlike today?'}</Text>
            <TextInput accessibilityLabel="Search menu" placeholder="Search coffee and food"
              placeholderTextColor={colors.mocha} value={search} onChangeText={setSearch}
              style={styles.search} clearButtonMode="while-editing" autoCorrect={false} />
            <View style={styles.filters}>
              {filters.map(label => (
                <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: category === label }}
                  onPress={() => setCategory(label)} style={[styles.chip, category === label && styles.active]}>
                  <Text style={[typography.label, category === label && styles.selected]}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        ListEmptyComponent={loading ? <ActivityIndicator color={colors.espresso} /> : failed ? (
          <View style={styles.header}>
            <Text style={typography.body}>Couldn’t load the menu. Check your connection.</Text>
            <PrimaryButton title="Try again" onPress={retry} />
          </View>
        ) : <Text style={typography.caption}>{items.length ? 'No matches. Try another filter or search.' : 'The menu is empty.'}</Text>}
      />
      {count > 0 && (
        <View style={{ padding: 16 }}>
          <PrimaryButton title={`View cart (${count})   ·   ${rand(subtotal)}`}
            onPress={() => router.push('/(customer)/cart')} />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  back: { width: 44, height: 44, marginLeft: 10, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingBottom: 20, gap: 14 },
  header: { gap: 14 },
  cards: { justifyContent: 'space-between' },
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 6, justifyContent: 'space-between', alignItems: 'center' },
  action: { minHeight: 44, justifyContent: 'center' },
  search: { ...typography.body, backgroundColor: colors.oat, borderRadius: 24, paddingHorizontal: 18, minHeight: 48 },
  filters: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10,
    minHeight: 44, backgroundColor: colors.oat, borderRadius: 22 },
  active: { backgroundColor: colors.espresso },
  selected: { color: colors.cream },
});
