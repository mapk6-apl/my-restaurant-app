import { PaymentCards } from '../../components/PaymentCards';
import { AccountLink } from '../../components/AccountLink';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomInput } from '../../components/CustomInput';
import { Header } from '../../components/Header';
import { PrimaryButton } from '../../components/PrimaryButton';
import { registerUser } from '../../services/authService';
import { colors, typography } from '../../theme';
import { validateEmail, validatePassword, validatePhone, validateRequired } from '../../utils/validation';

export default function RegisterScreen() {
  const router = useRouter();
  const { guestCart } = useLocalSearchParams<{ guestCart?: string }>();
  const [form, setForm] = useState({
    name: '', surname: '', email: '', phone: '', address: '', password: '', confirm: '',
  });
  const [registered, setRegistered] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const passwordTips = [
    { label: 'Use at least 12 characters', met: form.password.length >= 12 },
    { label: 'Include at least 1 special character (!, @, #)', met: /[\p{P}\p{S}]/u.test(form.password) },
  ];
  const errors = {
    name: validateRequired(form.name, 'First name'),
    surname: validateRequired(form.surname, 'Surname'),
    email: validateEmail(form.email),
    phone: validatePhone(form.phone),
    address: validateRequired(form.address, 'Delivery address'),
    password: validatePassword(form.password),
    confirm: form.confirm === form.password ? null : 'Passwords do not match.',
  };

  function field(key: keyof typeof form) {
    return {
      value: form[key],
      editable: !busy,
      onChangeText: (value: string) => setForm(previous => ({ ...previous, [key]: value })),
      error: submitted ? errors[key] ?? undefined : undefined,
    };
  }

  async function submit() {
    setSubmitted(true);
    if (busy || Object.values(errors).some(Boolean)) return;
    setBusy(true);
    try {
      const { name, surname, email, phone, address, password } = form;
      await registerUser({ name, surname, email, phone, address, password });
      setForm(current => ({ ...current, password: '', confirm: '' }));
      setRegistered(true);
    } catch (error) {
      Alert.alert('Could not create account', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (registered) {
    return (
      <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.cream }}>
        <Header title="Account created" />
        <ScrollView contentContainerStyle={{ padding: 24 }}>
          <Text style={typography.title}>Add a payment method</Text>
          <Text style={typography.caption}>Optional. You can skip this step and add a card later in My profile.</Text>
          <PaymentCards />
          <PrimaryButton title={guestCart === '1' ? 'Continue to checkout' : 'Continue to menu'}
            onPress={() => router.replace(guestCart === '1'
              ? { pathname: '/(customer)/checkout', params: { guestCart } }
              : '/(customer)/categories')} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.cream }}>
      <Header title="Create account" showBack />
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 24, width: '100%', maxWidth: 500, alignSelf: 'center' }}>
        <CustomInput label="First name" autoComplete="given-name" {...field('name')} />
        <CustomInput label="Surname" autoComplete="family-name" {...field('surname')} />
        <CustomInput label="Email address" autoComplete="email" keyboardType="email-address"
          autoCapitalize="none" autoCorrect={false} {...field('email')} />
        <CustomInput label="Phone number" autoComplete="tel" keyboardType="phone-pad" {...field('phone')} />
        <CustomInput label="Delivery address" autoComplete="street-address" {...field('address')} />
        <CustomInput label="Password" placeholder="At least 6 characters" secureTextEntry
          autoComplete="new-password" {...field('password')} />
        <View style={{ gap: 4, marginBottom: 16 }}>
          <Text style={typography.label}>Suggestions for a stronger password</Text>
          {passwordTips.map(({ label, met }) => (
            <Text key={label} style={met ? typography.label : typography.caption}
              accessibilityLabel={met ? `Done. ${label}` : label}>
              {met ? '✓' : '○'} {label}
            </Text>
          ))}
        </View>
        <CustomInput label="Confirm password" secureTextEntry autoComplete="new-password"
          onSubmitEditing={submit} {...field('confirm')} />
        <PrimaryButton title="Create account" onPress={submit} isLoading={busy} />
        <PrimaryButton title="Continue with Google" variant="outline" disabled={busy} style={{ marginTop: 12 }}
          onPress={() => router.push({ pathname: '/(auth)/google', params: guestCart ? { guestCart } : {} })} />
        <AccountLink guestCart={guestCart === '1'} disabled={busy} />
      </ScrollView>
    </SafeAreaView>
  );
}
