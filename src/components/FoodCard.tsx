import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { imageUrl } from '../services/api';
import { colors, typography } from '../theme';
import type { MenuItem } from '../types/restaurant';

export function FoodCard({ item }: { item: MenuItem }) {
  return (
    <View style={styles.card}>
      <Image source={{ uri: imageUrl(item.imageUrl) }} style={styles.photo} contentFit="cover" />
      <View style={styles.details}>
        <Text style={typography.label}>{item.name}</Text>
        <Text style={typography.caption}>{item.description}</Text>
        <Text style={item.available ? typography.label : styles.soldOut}>
          {item.available ? `R${(item.priceCents / 100).toFixed(2)}` : 'Sold out'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '48%', backgroundColor: 'white', borderRadius: 16, overflow: 'hidden',
    borderWidth: 1, borderColor: colors.oat },
  photo: { width: '100%', aspectRatio: 1.2, backgroundColor: colors.oat },
  details: { padding: 12, gap: 6, flex: 1 },
  soldOut: { ...typography.label, color: colors.error },
});
