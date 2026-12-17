import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography } from '../../theme';
import { Header } from '../../components/Header';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { CustomInput } from '../../components/CustomInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { loginUser, logoutUser } from '../../services/authService';
import type { User } from '../../types/restaurant';
import { validateEmail, validatePassword } from '../../utils/validation';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);

  async function handleLogin() {
    setSubmitted(true);
    if (emailError || passwordError || isLoading) return;

    setIsLoading(true);
    try {
      setUser(await loginUser(email.trim(), password));
      setPassword('');
      setSubmitted(false);
    } catch (error) {
      Alert.alert('Sign in failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await logoutUser();
      setUser(null);
    } catch {
      Alert.alert('Could not sign out', 'Please try again.');
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Header title="sombr" showBack />
      <ScrollView automaticallyAdjustKeyboardInsets contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <Text style={typography.title}>{user ? `Welcome, ${user.name}` : 'Welcome back'}</Text>
        <Text style={styles.subtitle}>{user ? user.email : 'Sign in to your sombr account.'}</Text>
        {user ? (
          <PrimaryButton title="Sign out" onPress={handleLogout} />
        ) : (
          <>
            <CustomInput label="Email address" placeholder="alex@example.com" value={email} onChangeText={setEmail}
              keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
              autoComplete="email" error={submitted && emailError || undefined} />
            <CustomInput label="Password" placeholder="••••••••" value={password} onChangeText={setPassword}
              secureTextEntry autoComplete="current-password" onSubmitEditing={handleLogin}
              error={submitted && passwordError || undefined} />
            <PrimaryButton title="Sign in   ›" onPress={handleLogin} isLoading={isLoading} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  page: { flexGrow: 1, width: '100%', maxWidth: 500, alignSelf: 'center', padding: 24 },
  subtitle: { ...typography.caption, marginTop: 8, marginBottom: 48 },
});
