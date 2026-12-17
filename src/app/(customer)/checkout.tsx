import { PaymentCards } from '../../components/PaymentCards';
import { openBrowserAsync } from 'expo-web-browser';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomInput } from '../../components/CustomInput';
import { useDispatch } from 'react-redux';
import { Header } from '../../components/Header';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ApiError } from '../../services/api';
import { verifyCardPayment, startCardPayment, quoteCart, type Quote } from '../../services/orderService';
import { readCart, saveCart } from '../../store/cartStorage';
import { CustomerContext } from '../../store/customerContext';
import { clearCart, lineTotal, type CartLine } from '../../store/slices/cartSlice';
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
  const dispatch = useDispatch();
  const [cardId, setCardId] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [paying, setPaying] = useState(false);
  const [receipt, setReceipt] = useState('');
  const [address, setAddress] = useState(defaultAddress);
  const [review, setReview] = useState<{ lines: CartLine[]; quote: Quote }>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (receipt) return;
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
  }, [attempt, cart, guest, receipt]);

  async function pay(checkOnly = false) {
    if (!review || paying || !address.trim()) return;
    setPaying(true);
    try {
      if (!checkOnly) {
        const payment = await startCardPayment(review.lines, review.quote, address.trim(), cardId);
        setStarted(true);
        if (payment.url) {
          const browser = await openBrowserAsync(payment.url);
          // Android returns as soon as the browser opens.
          if (browser.type === 'opened') return;
        }
      }
      const result = await verifyCardPayment(review.quote.orderId);
      setReceipt(result.orderId);
      if (guest) {
        await saveCart('sombr.cart.v1.guest', []).catch(() =>
          Alert.alert('Order placed', 'The guest cart could not be cleared on this device.'));
      } else {
        dispatch(clearCart());
      }
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        router.replace({ pathname: '/(auth)/login', params: guest ? { guestCart: '1' } : {} });
      } else {
        Alert.alert('Payment not confirmed', reason instanceof Error ? reason.message : 'Please try again.');
      }
    } finally {
      setPaying(false);
    }
  }

  if (receipt) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.page}>
          <Text style={typography.brand}>sombr</Text>
          <Text style={typography.headline}>Order received</Text>
          <Text style={typography.body}>Test payment successful. No real money was charged.</Text>
          <View style={styles.summary}>
            <Text style={typography.label}>Order #{receipt.slice(0, 8).toUpperCase()} · Pending</Text>
            <Text style={typography.body}>{address.trim()}</Text>
            {review && <Text style={typography.title}>{rand(review.quote.totalCents)}</Text>}
          </View>
          <PrimaryButton title="Track order" onPress={() => router.replace({
            pathname: '/(customer)/order/[id]', params: { id: receipt },
          })} />
          <PrimaryButton variant="secondary" title="Back to menu" onPress={() => router.dismissTo('/(customer)/categories')} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="Checkout" showBack={!paying} />
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.page}>
        <CustomInput label="Delivery address" editable={!paying && !started} value={address} onChangeText={setAddress}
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
          <PaymentCards selected={cardId} onSelect={setCardId} disabled={started || paying} />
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
          {started && (
            <PrimaryButton title="Check payment status" onPress={() => pay(true)} disabled={paying} />
          )}
          {(!started || !cardId) && (
            <PrimaryButton title={`${started ? 'Reopen card form' : 'Pay by card'} · ${rand(review.quote.totalCents)}`}
              onPress={() => pay()} isLoading={paying} disabled={!address.trim()} />
          )}
        </> : <ActivityIndicator accessibilityLabel="Checking prices" color={colors.espresso} />}
        <PrimaryButton disabled={paying} variant="secondary" title={guest ? 'Back to menu' : 'Review cart'}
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
