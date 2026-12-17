import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { colors } from '../theme';

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  disabled?: boolean;
  isLoading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export function PrimaryButton({
  title, onPress, variant = 'primary', disabled = false, isLoading = false, style, textStyle,
}: PrimaryButtonProps) {
  const color = variant === 'primary' || variant === 'danger' ? colors.cream : colors.espresso;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || isLoading, busy: isLoading }}
      disabled={disabled || isLoading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button, styles[variant], style,
        pressed && styles.pressed, disabled && styles.disabled,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator color={color} />
      ) : (
        <Text style={[styles.title, { color }, textStyle]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  primary: { backgroundColor: colors.espresso },
  secondary: { backgroundColor: colors.oat },
  danger: { backgroundColor: colors.error },
  outline: { borderWidth: 1, borderColor: colors.espresso },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
  title: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
});
