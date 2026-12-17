import { Text, View } from 'react-native';
import { colors, typography } from '../theme';
import type { OrderStatus } from '../types/restaurant';

export const stages = {
  pending: 'Pending',
  preparing: 'Preparing',
  out_for_delivery: 'Out for delivery',
  completed: 'Completed',
};

export function OrderProgress({ status }: { status: OrderStatus }) {
  const current = Object.keys(stages).indexOf(status);
  return (
    <View style={{ backgroundColor: colors.oat, padding: 18, borderRadius: 18, gap: 14 }}>
      {Object.values(stages).map((label, index) => (
        <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ color: colors.espresso, fontSize: 18, width: 24 }}>
            {index < current || status === 'completed' ? '✓' : index === current ? '●' : '○'}
          </Text>
          <Text style={index === current ? typography.body : typography.caption}>{label}</Text>
          {index === current && <Text style={typography.label}>Now</Text>}
        </View>
      ))}
    </View>
  );
}
