import { router } from 'expo-router';
import { rand } from '../utils/formatters';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { imageUrl } from '../services/api';
import { colors, typography } from '../theme';
import type { MenuItem } from '../types/restaurant';

export function FoodCard({ item }: { item: MenuItem }) {
  return (
    <Pressable style={styles.card} accessibilityRole="button" disabled={!item.available}
      onPress={() => router.push({ pathname: '/(customer)/item/[id]', params: { id: item.id } })}>
      <Image source={{ uri: imageUrl(item.imageUrl) }} style={styles.photo} contentFit="cover" />
      <View style={styles.details}>
        <Text style={typography.label}>{item.name}</Text>
        <Text style={typography.caption}>{item.description}</Text>
        <Text style={item.available ? typography.label : styles.soldOut}>
          {item.available ? rand(item.priceCents) : 'Sold out'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { width: '48%', backgroundColor: 'white', borderRadius: 16, overflow: 'hidden',
    borderWidth: 1, borderColor: colors.oat },
  photo: { width: '100%', aspectRatio: 1.2, backgroundColor: colors.oat },
  details: { padding: 12, gap: 6, flex: 1 },
  soldOut: { ...typography.label, color: colors.error },
});
