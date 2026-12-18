import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import { Header } from '../../../components/Header';
import { PrimaryButton } from '../../../components/PrimaryButton';
import { QuantityPicker } from '../../../components/QuantityPicker';
import { api, imageUrl } from '../../../services/api';
import { useCart } from '../../../store/store';
import { addItem, type CartLine, lineTotal, type ItemDetails, type MenuOption } from '../../../store/slices/cartSlice';
import { colors, typography } from '../../../theme';
import { rand } from '../../../utils/formatters';

const defaults: Record<string, string> = { Size: 'Medium', Milk: 'Whole', Sweetness: 'Regular' };

export default function ItemScreen() {
  const { id, edit } = useLocalSearchParams<{ id: string; edit?: string }>();
  const line = useCart().find(entry => entry.key === edit && entry.item.id === id);
  const [item, setItem] = useState<ItemDetails>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    api<ItemDetails>('/menu/' + encodeURIComponent(id))
      .then(data => { if (active) setItem(data); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [id, attempt]);

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="sombr" showBack />
      {item ? <Customise key={edit ?? item.id} item={item} line={line} /> : failed ? (
        <View style={styles.block}>
          <Text style={typography.body}>Couldn’t load this item.</Text>
          <PrimaryButton title="Try again" onPress={() => {
            setFailed(false);
            setAttempt(value => value + 1);
          }} />
        </View>
      ) : <ActivityIndicator style={{ flex: 1 }} color={colors.espresso} />}
    </SafeAreaView>
  );
}

function Customise({ item, line }: { item: ItemDetails; line?: CartLine }) {
  const dispatch = useDispatch();
  const [quantity, setQuantity] = useState(line?.quantity ?? 1);
  const [choices, setChoices] = useState<Record<string, MenuOption>>({});
  const groups = Array.from(new Set([...Object.keys(defaults), ...item.options.map(option => option.group)]))
    .map(group => ({ group, options: item.options.filter(option => option.group === group) }))
    .filter(({ options }) => options.length > 0);
  const selected = groups.map(({ group, options }) =>
    choices[group] ?? options.find(option => line?.options.some(saved => saved.id === option.id))
    ?? options.find(option => option.name === defaults[group]) ?? options[0]);
  const selection = { item, options: selected, quantity };

  function addToCart() {
    if (line) {
      dispatch(addItem({ ...selection, replaces: line.key }));
      if (router.canGoBack()) router.back();
      else router.replace('/(customer)/cart');
      return;
    }
    dispatch(addItem(selection));
    router.replace('/(customer)/cart');
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.block}>
        <Image source={{ uri: imageUrl(item.imageUrl) }} style={styles.photo} contentFit="cover" />
        <Text style={typography.title}>{item.name}</Text>
        <Text style={typography.body}>{item.description}</Text>
        {groups.map(({ group, options }, index) => (
          <View key={group} style={{ gap: 8 }}>
            <Text style={typography.label}>{group}</Text>
            <View style={styles.row}>
              {options.map(option => {
                const active = selected[index].id === option.id;
                return (
                  <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ checked: active }}
                    onPress={() => setChoices({ ...choices, [group]: option })}
                    style={[styles.choice, active && { backgroundColor: colors.espresso }]}>
                    <Text style={[typography.label, active && styles.light]}>{option.name}</Text>
                    {option.extraCents > 0 && (
                      <Text style={[typography.caption, active && styles.light]}>+{rand(option.extraCents)}</Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
        <View style={styles.row}>
          <Text style={typography.label}>Quantity</Text>
          <QuantityPicker value={quantity} onChange={setQuantity} />
        </View>
      </ScrollView>
      <View style={styles.block}>
        <PrimaryButton disabled={!item.available} onPress={addToCart}
          title={item.available ? `${line ? 'Save changes' : 'Add to cart'}   ·   ${rand(lineTotal(selection))}` : 'Sold out'} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  block: { padding: 20, gap: 16 },
  photo: { width: '100%', aspectRatio: 1.6, borderRadius: 20, backgroundColor: colors.oat },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' },
  choice: { flexGrow: 1, minHeight: 56, borderRadius: 24, padding: 8, backgroundColor: colors.oat,
    alignItems: 'center', justifyContent: 'center' },
  light: { color: colors.cream },
});
