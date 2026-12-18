import { openBrowserAsync } from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { confirmSetup, listCards, removeCard, startSetup, type Card } from '../services/cardService';
import { colors, typography } from '../theme';
import { PrimaryButton } from './PrimaryButton';

type Props = {
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  disabled?: boolean;
};

export function PaymentCards({ selected, onSelect, disabled }: Props) {
  const [cards, setCards] = useState<Card[]>([]);
  const [setup, setSetup] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    listCards().then(data => { if (active) setCards(data); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);

  async function manage(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
      setCards(await listCards());
      setFailed(false);
    } catch (error) {
      Alert.alert('Card update failed', error instanceof Error ? error.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function addCard() {
    let id = setup;
    if (!id) {
      const session = await startSetup();
      id = session.id;
      setSetup(id);
      const browser = await openBrowserAsync(session.url);
      if (browser.type === 'opened') return;
    }
    await confirmSetup(id);
    setSetup('');
  }

  function remove(card: Card) {
    Alert.alert('Remove card?', `${card.brand} ending in ${card.lastFour}`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => manage(async () => {
        await removeCard(card.id);
      }) },
    ]);
  }

  const choices = onSelect ? [{ id: null, brand: 'Pay with a new card', lastFour: '' }, ...cards] : cards;
  return (
    <View style={styles.panel}>
      <Text style={typography.label}>{onSelect ? 'Payment method' : 'Saved cards'}</Text>
      {failed && <Text style={typography.caption}>Couldn’t load saved cards.</Text>}
      {choices.map(card => (
        <Pressable key={card.id ?? 'new'} disabled={disabled || busy}
          accessibilityRole={onSelect ? 'radio' : 'button'}
          accessibilityState={onSelect ? { checked: selected === card.id } : undefined}
          style={styles.row} onPress={() => onSelect ? onSelect(card.id) : card.id && remove(card as Card)}>
          <Text style={typography.body}>{card.id ? `${card.brand} •••• ${card.lastFour}` : card.brand}</Text>
          <Text style={typography.label}>{onSelect ? (selected === card.id ? '●' : '○') : 'Remove'}</Text>
        </Pressable>
      ))}
      {onSelect ? (
        <Text style={typography.caption}>
          {selected == null && 'Enter your new card details on Paystack, then return here. '}
          Test mode · Use test cards only. No real money is charged.
        </Text>
      ) : <>
        <Text style={typography.caption}>Test mode · Paystack verifies your card with a R1.00 test payment. Use test cards only. No real money is charged.</Text>
        <PrimaryButton variant="secondary" title={setup ? 'Check card setup' : 'Add card'}
          disabled={disabled} isLoading={busy} onPress={() => manage(addCard)} />
        {!!setup && <PrimaryButton variant="outline" title="Cancel setup" disabled={busy} onPress={() => setSetup('')} />}
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 12, marginVertical: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 14, backgroundColor: colors.oat, borderRadius: 14 },
});
