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
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Text style={styles.brand}>sombr</Text>
      <Text style={styles.heading}>{user ? `Welcome, ${user.name}` : 'Welcome back'}</Text>
      {user ? (
        <PrimaryButton title="Sign out" onPress={handleLogout} style={styles.button} />
      ) : (
        <>
          <CustomInput label="Email" value={email} onChangeText={setEmail}
            keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
            autoComplete="email" error={submitted && emailError || undefined} />
          <CustomInput label="Password" value={password} onChangeText={setPassword}
            secureTextEntry autoComplete="current-password" onSubmitEditing={handleLogin}
            error={submitted && passwordError || undefined} />
          <PrimaryButton title="Sign in" onPress={handleLogin} isLoading={isLoading} style={styles.button} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center', padding: 24, backgroundColor: '#FFFCF6' },
  brand: { color: '#38261D', fontSize: 36, fontWeight: '700', marginBottom: 48 },
  heading: { color: '#38261D', fontSize: 26, fontWeight: '600', marginBottom: 24 },
  button: { backgroundColor: '#38261D', borderRadius: 26, minHeight: 52 },
});
