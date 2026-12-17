import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, type TextInputProps } from 'react-native';
import { colors, typography } from '../theme';

interface CustomInputProps extends TextInputProps {
  label: string;
  error?: string;
}

export function CustomInput({ label, error, style, onFocus, onBlur, ...props }: CustomInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.container}>
      <Text style={typography.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.mocha}
        selectionColor={colors.espresso}
        {...props}
        onFocus={event => { setFocused(true); onFocus?.(event); }}
        onBlur={event => { setFocused(false); onBlur?.(event); }}
        style={[styles.input, style, focused && styles.focused, !!error && styles.invalid]}
      />
      {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 16, gap: 7 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.oat,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.espresso,
    backgroundColor: colors.oat,
  },
  focused: { borderColor: colors.mocha },
  invalid: { borderColor: colors.error },
  error: { ...typography.caption, color: colors.error },
});
