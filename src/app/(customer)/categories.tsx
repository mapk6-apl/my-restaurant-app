import { useDispatch } from 'react-redux';
import { useCart } from '../../store/store';
import { clearCart, lineTotal } from '../../store/slices/cartSlice';
import { rand } from '../../utils/formatters';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FoodCard } from '../../components/FoodCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { api } from '../../services/api';
import { getCurrentUser, logoutUser } from '../../services/authService';
import { colors, typography } from '../../theme';
import type { MenuItem, User } from '../../types/restaurant';

const filters = ['All', 'Coffee', 'Food', 'Iced'];

export default function MenuScreen() {
  const router = useRouter();
  const dispatch = useDispatch();
  const cart = useCart();
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = cart.reduce((sum, line) => sum + lineTotal(line), 0);
  const [user, setUser] = useState<User | null>(null);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([api<MenuItem[]>('/menu'), getCurrentUser()])
      .then(([menu, profile]) => {
        if (!active) return;
        setItems(menu);
        setUser(profile);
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

  async function handleAccount() {
    if (!user) return router.replace('/(auth)/login');
    try {
      await logoutUser();
      dispatch(clearCart());
      setUser(null);
    } catch {
      Alert.alert('Could not sign out', 'Please try again.');
    }
  }

  const query = search.trim().toLowerCase();
  const visible = items.filter(item => {
    const matches = category === 'All' || category === item.category ||
      (category === 'Iced' && /^iced /i.test(item.name));
    return matches && item.name.toLowerCase().includes(query);
  });

  return (
    <SafeAreaView style={styles.screen}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to welcome"
        onPress={() => router.dismissTo('/')} style={styles.back}>
        <Text style={typography.title}>←</Text>
      </Pressable>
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
              {!loading && !failed && (
                <Pressable accessibilityRole="button" onPress={handleAccount} style={styles.action}>
                  <Text style={typography.label}>{user ? 'Sign out' : 'Sign in'}</Text>
                </Pressable>
              )}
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
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  action: { minHeight: 44, justifyContent: 'center' },
  search: { ...typography.body, backgroundColor: colors.oat, borderRadius: 24, paddingHorizontal: 18, minHeight: 48 },
  filters: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10,
    minHeight: 44, backgroundColor: colors.oat, borderRadius: 22 },
  active: { backgroundColor: colors.espresso },
  selected: { color: colors.cream },
});
