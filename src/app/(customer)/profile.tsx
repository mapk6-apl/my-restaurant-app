import { PaymentCards } from '../../components/PaymentCards';
import { Redirect, router } from 'expo-router';
import { useContext, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomInput } from '../../components/CustomInput';
import { Header } from '../../components/Header';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ApiError } from '../../services/api';
import { logoutUser, updateProfile, type ProfileDetails } from '../../services/authService';
import { CustomerContext } from '../../store/customerContext';
import { colors, typography } from '../../theme';
import type { User } from '../../types/restaurant';
import { validateEmail, validatePhone, validateRequired } from '../../utils/validation';

export default function ProfileScreen() {
  const customer = useContext(CustomerContext);
  if (!customer) return <Redirect href="/(auth)/login" />;
  return <ProfileForm {...customer} />;
}

function details({ name, surname, email, phone, address }: User): ProfileDetails {
  return { name, surname, email, phone, address };
}

function ProfileForm({ user, updateUser }: { user: User; updateUser: (user: User) => void }) {
  const [form, setForm] = useState(() => details(user));
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const errors = {
    name: validateRequired(form.name, 'First name'),
    surname: validateRequired(form.surname, 'Surname'),
    email: validateEmail(form.email),
    phone: validatePhone(form.phone),
    address: validateRequired(form.address, 'Delivery address'),
  };

  // Send only edited fields so other profile changes are preserved.
  const changes: Partial<ProfileDetails> = {};
  for (const key of Object.keys(form) as (keyof ProfileDetails)[]) {
    if (form[key].trim() !== user[key]) changes[key] = form[key].trim();
  }

  function field(key: keyof ProfileDetails) {
    return {
      value: form[key],
      editable: !busy,
      onChangeText: (value: string) => {
        setSaved(false);
        setForm(current => ({ ...current, [key]: value }));
      },
      error: submitted ? errors[key] ?? undefined : undefined,
    };
  }

  async function signOut() {
    setBusy(true);
    try {
      await logoutUser();
      router.dismissTo('/');
    } catch {
      Alert.alert('Could not sign out', 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setSubmitted(true);
    if (busy || Object.values(errors).some(Boolean) || !Object.keys(changes).length) return;
    setBusy(true);
    try {
      const updated = await updateProfile(changes);
      updateUser(updated);
      setForm(details(updated));
      setSaved(true);
      setSubmitted(false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        Alert.alert('Session expired', 'Please sign in again.');
        router.replace('/(auth)/login');
      } else {
        Alert.alert('Could not save changes', error instanceof Error ? error.message : 'Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="My profile" showBack />
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.page}>
        <View style={styles.person}>
          <Text style={styles.initials}>{user.name[0]}{user.surname[0]}</Text>
          <Text style={[typography.title, { flex: 1 }]}>{user.name} {user.surname}</Text>
        </View>
        <CustomInput label="First name" autoComplete="given-name" {...field('name')} />
        <CustomInput label="Surname" autoComplete="family-name" {...field('surname')} />
        <CustomInput label="Email address" autoComplete="email" keyboardType="email-address"
          autoCapitalize="none" autoCorrect={false} {...field('email')} />
        <CustomInput label="Phone number" autoComplete="tel" keyboardType="phone-pad" {...field('phone')} />
        <CustomInput label="Delivery address" autoComplete="street-address" multiline {...field('address')} />
        {saved && <Text accessibilityRole="alert" style={styles.feedback}>Profile updated</Text>}
        <PrimaryButton title="Save changes" onPress={save} isLoading={busy} disabled={!Object.keys(changes).length} />
        <PaymentCards disabled={busy} />
        <PrimaryButton title="Sign out" variant="secondary" onPress={signOut} disabled={busy} style={{ marginTop: 12 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  page: { width: '100%', maxWidth: 500, alignSelf: 'center', padding: 24 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 24 },
  initials: { ...typography.title, backgroundColor: colors.oat, borderRadius: 32, overflow: 'hidden',
    textTransform: 'uppercase', width: 64, lineHeight: 64, textAlign: 'center' },
  feedback: { ...typography.label, textAlign: 'center', marginBottom: 12 },
});
