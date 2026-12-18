import { useLocalSearchParams, useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomInput } from '../../components/CustomInput';
import { RegistrationComplete } from '../../components/RegistrationComplete';
import { Header } from '../../components/Header';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ApiError } from '../../services/api';
import { redeemGoogleCode } from '../../services/authService';
import { colors, typography } from '../../theme';

export default function GoogleSignIn() {
  const router = useRouter();
  const { guestCart } = useLocalSearchParams<{ guestCart?: string }>();
  const [code, setCode] = useState('');
  const [profile, setProfile] = useState({ name: '', surname: '', phone: '', address: '' });
  const [email, setEmail] = useState('');
  const [registered, setRegistered] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const api = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
  const hosted = api?.startsWith('https://');

  function field(key: keyof typeof profile) {
    return {
      editable: !busy,
      value: profile[key],
      onChangeText: (value: string) => setProfile(current => ({ ...current, [key]: value })),
    };
  }

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await redeemGoogleCode(code, email ? profile : undefined);
      if ('needsProfile' in result) {
        setProfile({ name: result.name, surname: result.surname, phone: '', address: '' });
        setEmail(result.email);
        return;
      }
      if (result.user.role === 'admin') router.replace('/(admin)/dashboard');
      else if (email) {
        setCode('');
        setRegistered(true);
      } else if (guestCart === '1') router.replace({ pathname: '/(customer)/checkout', params: { guestCart } });
      else router.replace('/(customer)/categories');
    } catch (reason) {
      if (reason instanceof ApiError && [401, 409].includes(reason.status)) {
        setEmail('');
        setCode('');
      }
      setError(reason instanceof Error ? reason.message : 'Please try signing in again.');
    } finally {
      setBusy(false);
    }
  }

  if (registered) return <RegistrationComplete guestCart={guestCart} />;

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.cream }}>
      <Header title="sombr" showBack={!busy} />
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 24, width: '100%', maxWidth: 500, alignSelf: 'center' }}>
        <Text style={typography.title}>{email ? 'Your delivery details' : 'Sign in with Google'}</Text>
        {email ? <>
          <Text style={[typography.body, { marginVertical: 18 }]}>{email}</Text>
          <CustomInput label="First name" autoComplete="given-name" {...field('name')} />
          <CustomInput label="Surname" autoComplete="family-name" {...field('surname')} />
          <CustomInput label="Phone number" keyboardType="phone-pad" autoComplete="tel" {...field('phone')} />
          <CustomInput label="Delivery address" autoComplete="street-address" {...field('address')} />
        </> : <>
          {hosted ? (
            <PrimaryButton variant="outline" title="Open Google sign-in" disabled={busy}
              style={{ marginTop: 20 }} onPress={() => openBrowserAsync(api + '/auth/google')
                .catch(() => setError('Could not open your browser. Please try again.'))} />
          ) : (
            <Text selectable style={[typography.body, { marginTop: 20 }]}>
              Open this page on the computer running Sombr:{'\n'}http://localhost:3000/api/auth/google
            </Text>
          )}
          <Text style={[typography.caption, { marginVertical: 16 }]}>
            Choose your Google account, then enter the code shown in your browser within 5 minutes.
          </Text>
          <CustomInput label="Sign-in code" value={code} editable={!busy} autoCapitalize="characters"
            autoCorrect={false} maxLength={10} onChangeText={value => setCode(value.trim().toUpperCase())} />
        </>}
        {!!error && <Text accessibilityRole="alert" style={{ color: colors.error, marginBottom: 16 }}>{error}</Text>}
        <PrimaryButton title={email ? 'Create account' : 'Continue'} onPress={submit}
          disabled={code.length !== 10} isLoading={busy} />
      </ScrollView>
    </SafeAreaView>
  );
}
