import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { Header } from '../../components/Header';
import { PrimaryButton } from '../../components/PrimaryButton';
import { getCurrentUser } from '../../services/authService';
import { readCart, saveCart } from '../../store/cartStorage';
import { createStore } from '../../store/store';
import { colors, typography } from '../../theme';
import { CustomerContext } from '../../store/customerContext';

async function openCart() {
  const user = await getCurrentUser();
  const key = `sombr.cart.v1.${user?.id ?? 'guest'}`;
  const store = createStore(await readCart(key));
  return { user, key, store };
}

export default function CustomerLayout() {
  const [session, setSession] = useState<Awaited<ReturnType<typeof openCart>>>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    openCart().then(result => {
      if (active) setSession(result);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => {
    if (!session) return;
    const { store, key } = session;
    let previous = store.getState().cart;
    return store.subscribe(() => {
      const lines = store.getState().cart;
      if (previous === lines) return;
      previous = lines;
      saveCart(key, lines).catch(() => Alert.alert('Cart changes could not be saved on this device.'));
    });
  }, [session]);

  if (!session) {
    return (
      <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.cream, gap: 16 }}>
        <Header title="sombr" showBack />
        {failed ? <>
          <Text style={[typography.body, { textAlign: 'center' }]}>Couldn’t open your cart.</Text>
          <PrimaryButton title="Try again" onPress={() => {
            setFailed(false);
            setAttempt(value => value + 1);
          }} />
        </> : <ActivityIndicator color={colors.espresso} />}
      </SafeAreaView>
    );
  }

  return (
    <CustomerContext.Provider value={session.user && {
      user: session.user,
      updateUser: user => setSession(current =>
        current?.user?.id === user.id ? { ...current, user } : current),
    }}>
      <Provider store={session.store}>
        <Stack screenOptions={{ headerShown: false }} />
      </Provider>
    </CustomerContext.Provider>
  );
}
