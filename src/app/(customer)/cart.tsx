import { useCallback, useContext, useState } from 'react';
import { CustomerContext } from '../../store/customerContext';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import { Header } from '../../components/Header';
import { PrimaryButton } from '../../components/PrimaryButton';
import { QuantityPicker } from '../../components/QuantityPicker';
import { api, imageUrl } from '../../services/api';
import type { Restaurant } from '../../types/restaurant';
import { clearCart, lineTotal, removeItem, setQuantity } from '../../store/slices/cartSlice';
import { useCart } from '../../store/store';
import { colors, typography } from '../../theme';
import { rand } from '../../utils/formatters';

export default function CartScreen() {
  const customer = useContext(CustomerContext);
  const lines = useCart();
  const dispatch = useDispatch();
  const subtotal = lines.reduce((sum, line) => sum + lineTotal(line), 0);
  const [fee, setFee] = useState<number | 'loading' | 'unavailable'>('loading');
  const hasItems = lines.length > 0;

  useFocusEffect(useCallback(() => {
    if (!hasItems) return;
    const controller = new AbortController();
    setFee('loading');
    api<Restaurant | null>('/restaurant', { signal: controller.signal })
      .then(shop => {
        // Checkout also defaults to free delivery until the restaurant is configured.
        if (!controller.signal.aborted) setFee(shop?.deliveryFeeCents ?? 0);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFee('unavailable');
      });
    return () => controller.abort();
  }, [hasItems]));

  function confirmClear() {
    Alert.alert('Clear cart?', 'Remove all items from your cart?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear cart', style: 'destructive', onPress: () => dispatch(clearCart()) },
    ]);
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="Your cart" showBack />
      <ScrollView contentContainerStyle={styles.block}>
        {lines.length > 0 && (
          <Pressable accessibilityRole="button" style={{ alignSelf: 'flex-end' }} onPress={confirmClear}>
            <Text style={styles.remove}>Clear cart</Text>
          </Pressable>
        )}
        {!lines.length && <Text style={typography.title}>Your cart is empty</Text>}
        {lines.map(line => (
          <View key={line.key} style={styles.line}>
            <View style={styles.row}>
              <Image source={{ uri: imageUrl(line.item.imageUrl) }} style={styles.photo} />
              <View style={{ flex: 1 }}>
                <Text style={typography.body}>{line.item.name}</Text>
                {!!line.options.length && (
                  <Text style={typography.caption}>{line.options.map(option => option.name).join(' · ')}</Text>
                )}
              </View>
              <Text style={typography.label}>{rand(lineTotal(line))}</Text>
            </View>
            <View style={styles.row}>
              <Pressable accessibilityRole="button" onPress={() => dispatch(removeItem(line.key))}>
                <Text style={styles.remove}>Remove</Text>
              </Pressable>
              {!!line.options.length && (
                <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${line.item.name} options`}
                  onPress={() => router.push({
                    pathname: '/(customer)/item/[id]', params: { id: line.item.id, edit: line.key },
                  })}>
                  <Text style={[typography.label, { lineHeight: 44 }]}>Edit options</Text>
                </Pressable>
              )}
              <QuantityPicker value={line.quantity}
                onChange={quantity => dispatch(setQuantity({ key: line.key, quantity }))} />
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={styles.block}>
        {hasItems && <>
          <View style={{ gap: 8 }}>
            <View style={styles.row}>
              <Text style={typography.body}>Subtotal</Text>
              <Text style={typography.label}>{rand(subtotal)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={typography.body}>Delivery</Text>
              <Text style={typography.label}>
                {fee === 'loading' ? 'Checking…' : fee === 'unavailable' ? 'Confirmed at checkout' : fee === 0 ? 'Free' : rand(fee)}
              </Text>
            </View>
            {typeof fee === 'number' && (
              <View style={styles.row}>
                <Text style={typography.title}>Total</Text>
                <Text style={typography.title}>{rand(subtotal + fee)}</Text>
              </View>
            )}
          </View>
          <PrimaryButton title={customer ? 'Checkout   ›' : 'Sign in to checkout   ›'}
            onPress={() => customer ? router.push('/(customer)/checkout')
              : router.replace({ pathname: '/(auth)/login', params: { guestCart: '1' } })} />
        </>}
        <PrimaryButton variant="secondary" title="Back to menu" onPress={() => router.dismissTo('/(customer)/categories')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  block: { padding: 20, gap: 20 },
  line: { gap: 12, paddingBottom: 16, borderBottomWidth: 1, borderColor: colors.oat },
  row: { flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  photo: { height: 76, width: 76, borderRadius: 14, backgroundColor: colors.oat },
  remove: { ...typography.label, color: colors.error, lineHeight: 44 },
});
