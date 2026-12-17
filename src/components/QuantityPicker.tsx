import { Pressable, Text, View } from 'react-native';
import { colors, typography } from '../theme';

type Props = { value: number; onChange: (value: number) => void };

export function QuantityPicker({ value, onChange }: Props) {
  const button = { width: 44, height: 44, textAlign: 'center', lineHeight: 44 } as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.oat, borderRadius: 22 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Decrease quantity"
        disabled={value <= 1} onPress={() => onChange(value - 1)}>
        <Text style={[typography.title, button, value <= 1 && { opacity: 0.35 }]}>−</Text>
      </Pressable>
      <Text style={typography.label}>{value}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Increase quantity" onPress={() => onChange(value + 1)}>
        <Text style={[typography.title, button]}>+</Text>
      </Pressable>
    </View>
  );
}
