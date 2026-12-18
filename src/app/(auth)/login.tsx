import { AccountLink } from '../../components/AccountLink';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography } from '../../theme';
import { Header } from '../../components/Header';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { CustomInput } from '../../components/CustomInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { loginUser } from '../../services/authService';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { validateEmail, validatePassword } from '../../utils/validation';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const router = useRouter();
  const { guestCart } = useLocalSearchParams<{ guestCart?: string }>();
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);

  async function handleLogin() {
    setSubmitted(true);
    if (emailError || passwordError || isLoading) return;

    setIsLoading(true);
    try {
      const user = await loginUser(email.trim(), password);
      if (user.role === 'admin') {
        router.replace('/(admin)/dashboard');
      } else if (guestCart === '1') {
        router.replace({ pathname: '/(customer)/checkout', params: { guestCart } });
      } else {
        router.replace('/(customer)/categories');
      }
    } catch (error) {
      Alert.alert('Sign in failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="sombr" showBack />
      <ScrollView automaticallyAdjustKeyboardInsets contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <Text style={typography.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Sign in to your sombr account.</Text>
        <CustomInput label="Email address" placeholder="alex@example.com" value={email} onChangeText={setEmail}
          keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
          autoComplete="email" error={submitted && emailError || undefined} />
        <CustomInput label="Password" placeholder="••••••••" value={password} onChangeText={setPassword}
          secureTextEntry autoComplete="current-password" onSubmitEditing={handleLogin}
          error={submitted && passwordError || undefined} />
        <PrimaryButton title="Sign in   ›" onPress={handleLogin} isLoading={isLoading} />
        <PrimaryButton title="Continue with Google" variant="outline" disabled={isLoading} style={{ marginTop: 12 }}
          onPress={() => router.push({ pathname: '/(auth)/google', params: guestCart ? { guestCart } : {} })} />
        <AccountLink guestCart={guestCart === '1'} signUp disabled={isLoading} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  page: { flexGrow: 1, width: '100%', maxWidth: 500, alignSelf: 'center', padding: 24 },
  subtitle: { ...typography.caption, marginTop: 8, marginBottom: 48 },
});
