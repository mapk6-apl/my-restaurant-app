import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import { Header } from '../../components/Header';
import { PrimaryButton } from '../../components/PrimaryButton';
import { QuantityPicker } from '../../components/QuantityPicker';
import { imageUrl } from '../../services/api';
import { lineTotal, removeItem, setQuantity } from '../../store/slices/cartSlice';
import { useCart } from '../../store/store';
import { colors, typography } from '../../theme';
import { rand } from '../../utils/formatters';

export default function CartScreen() {
  const lines = useCart();
  const dispatch = useDispatch();
  const subtotal = lines.reduce((sum, line) => sum + lineTotal(line), 0);

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="Your cart" showBack />
      <ScrollView contentContainerStyle={styles.block}>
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
              <QuantityPicker value={line.quantity}
                onChange={quantity => dispatch(setQuantity({ key: line.key, quantity }))} />
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={styles.block}>
        <View style={styles.row}>
          <Text style={typography.body}>Subtotal</Text>
          <Text style={typography.title}>{rand(subtotal)}</Text>
        </View>
        <PrimaryButton title="Back to menu" onPress={() => router.dismissTo('/(customer)/categories')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  block: { padding: 20, gap: 20 },
  line: { gap: 12, paddingBottom: 16, borderBottomWidth: 1, borderColor: colors.oat },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  photo: { height: 76, width: 76, borderRadius: 14, backgroundColor: colors.oat },
  remove: { ...typography.label, color: colors.error, lineHeight: 44 },
});
