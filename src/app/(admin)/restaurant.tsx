import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomInput } from '../../components/CustomInput';
import { Header } from '../../components/Header';
import { PrimaryButton } from '../../components/PrimaryButton';
import { adminRequest } from '../../services/adminService';
import { api, ApiError } from '../../services/api';
import { colors, typography } from '../../theme';
import type { Restaurant } from '../../types/restaurant';
import { rand } from '../../utils/formatters';

const blank: Restaurant = { name: 'Sombr', address: '', phone: '', openingHours: '', deliveryFeeCents: 0 };

export default function RestaurantScreen() {
  const [shop, setShop] = useState<Restaurant>();
  const [fee, setFee] = useState('');
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api<Restaurant | null>('/restaurant', { signal: controller.signal })
      .then(result => {
        if (controller.signal.aborted) return;
        const details = result ?? blank;
        setShop(details);
        setFee((details.deliveryFeeCents / 100).toFixed(2));
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);

  const amount = fee.trim().replace(',', '.');
  const validFee = /^\d{1,6}(\.\d{1,2})?$/.test(amount);
  const deliveryFeeCents = Math.round(Number(amount) * 100);

  async function save() {
    if (!shop || busy || !validFee) return;
    setBusy(true);
    try {
      const saved = await adminRequest<Restaurant>('/restaurant', {
        method: 'PUT', body: JSON.stringify({ ...shop, deliveryFeeCents }),
      });
      setShop(saved);
      setFee((saved.deliveryFeeCents / 100).toFixed(2));
      Alert.alert('Restaurant updated', 'Customers can now see the saved details.');
    } catch (error) {
      if (error instanceof ApiError && [401, 403].includes(error.status)) {
        router.replace('/(auth)/login');
      } else {
        Alert.alert('Could not save', error instanceof Error ? error.message : 'Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="Restaurant details" showBack={!busy} />
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.page}>
        {failed ? <>
          <Text style={typography.body}>Couldn’t load restaurant details.</Text>
          <PrimaryButton title="Try again" onPress={() => {
            setFailed(false);
            setAttempt(value => value + 1);
          }} />
        </> : shop ? <>
          <CustomInput label="Restaurant name" value={shop.name} editable={!busy}
            onChangeText={name => setShop({ ...shop, name })} />
          <CustomInput label="Street address" multiline value={shop.address} editable={!busy}
            onChangeText={address => setShop({ ...shop, address })} />
          <CustomInput label="Contact number" keyboardType="phone-pad" value={shop.phone} editable={!busy}
            onChangeText={phone => setShop({ ...shop, phone })} />
          <CustomInput label="Opening hours" multiline placeholder="Mon–Fri 07:00–17:00"
            value={shop.openingHours} editable={!busy} onChangeText={openingHours => setShop({ ...shop, openingHours })} />
          <View style={styles.delivery}>
            <CustomInput label="Delivery fee (R)" keyboardType="decimal-pad" value={fee}
              editable={!busy} onChangeText={setFee} error={validFee ? undefined : 'Enter a fee such as 20.00 or 0.'} />
            {validFee && <Text style={typography.caption}>
              {deliveryFeeCents ? rand(deliveryFeeCents) + ' per order' : 'Free delivery'}
            </Text>}
          </View>
          <PrimaryButton title="Save changes" onPress={save} disabled={!validFee} isLoading={busy} />
        </> : <ActivityIndicator color={colors.espresso} />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  page: { padding: 22, maxWidth: 520, width: '100%', alignSelf: 'center' },
  delivery: { borderTopWidth: 1, borderColor: colors.latte, paddingVertical: 20 },
});
