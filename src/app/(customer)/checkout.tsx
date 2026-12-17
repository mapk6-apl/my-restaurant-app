import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useContext, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomInput } from '../../components/CustomInput';
import { Header } from '../../components/Header';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ApiError } from '../../services/api';
import { quoteCart, type Quote } from '../../services/orderService';
import { readCart } from '../../store/cartStorage';
import { CustomerContext } from '../../store/customerContext';
import { lineTotal, type CartLine } from '../../store/slices/cartSlice';
import { useCart } from '../../store/store';
import { colors, typography } from '../../theme';
import { rand } from '../../utils/formatters';

export default function CheckoutScreen() {
  const customer = useContext(CustomerContext);
  const { guestCart } = useLocalSearchParams<{ guestCart?: string }>();
  if (!customer) return <Redirect href="/(auth)/login" />;
  return <Review guest={guestCart === '1'} defaultAddress={customer.user.address} />;
}

function Review({ guest, defaultAddress }: { guest: boolean; defaultAddress: string }) {
  const cart = useCart();
  const [address, setAddress] = useState(defaultAddress);
  const [review, setReview] = useState<{ lines: CartLine[]; quote: Quote }>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      const lines = guest ? await readCart('sombr.cart.v1.guest') : cart;
      if (!lines.length) throw new Error('Your cart is empty.');
      const quote = await quoteCart(lines);
      if (active) setReview({ lines, quote });
    }
    load().catch(reason => {
      if (!active) return;
      if (reason instanceof ApiError && reason.status === 401) {
        router.replace({ pathname: '/(auth)/login', params: guest ? { guestCart: '1' } : {} });
      } else {
        setError(reason instanceof Error ? reason.message : 'Could not check your cart.');
      }
    });
    return () => { active = false; };
  }, [attempt, cart, guest]);

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="Checkout" showBack />
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.page}>
        <CustomInput label="Delivery address" value={address} onChangeText={setAddress}
          multiline autoComplete="street-address" error={address.trim() ? undefined : 'Enter a delivery address.'} />
        <Text style={typography.caption}>Changes here apply to this order only.</Text>
        <Text style={typography.title}>{guest ? 'Your guest cart' : 'Your order'}</Text>
        {error ? <>
          <Text accessibilityRole="alert" style={typography.body}>{error}</Text>
          <PrimaryButton title="Try again" onPress={() => {
            setError('');
            setAttempt(value => value + 1);
          }} />
        </> : review ? <>
          {review.lines.map((line, index) => (
            <View key={line.key} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={typography.body}>{line.quantity} × {line.item.name}</Text>
                {!!line.options.length && (
                  <Text style={typography.caption}>{line.options.map(option => option.name).join(' · ')}</Text>
                )}
                {lineTotal(line) !== review.quote.totals[index] && <Text style={typography.label}>Price updated</Text>}
              </View>
              <Text style={typography.label}>{rand(review.quote.totals[index])}</Text>
            </View>
          ))}
          <View style={styles.summary}>
            <View style={styles.row}>
              <Text style={typography.body}>Subtotal</Text>
              <Text style={typography.body}>{rand(review.quote.subtotalCents)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={typography.body}>Delivery</Text>
              <Text style={typography.body}>{rand(review.quote.deliveryFeeCents)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={typography.title}>Total</Text>
              <Text style={typography.title}>{rand(review.quote.totalCents)}</Text>
            </View>
          </View>
        </> : <ActivityIndicator accessibilityLabel="Checking prices" color={colors.espresso} />}
        <PrimaryButton variant="secondary" title={guest ? 'Back to menu' : 'Review cart'}
          onPress={() => router.dismissTo(guest ? '/(customer)/categories' : '/(customer)/cart')} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  page: { padding: 22, gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  summary: { backgroundColor: colors.oat, borderRadius: 18, padding: 18, gap: 12 },
});
