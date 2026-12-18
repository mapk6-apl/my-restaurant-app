import { useNavigation } from 'expo-router';
import type { NavigationProp } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Alert } from 'react-native';
import { logoutUser } from '../services/authService';

export function useLogout() {
  const root = useNavigation<NavigationProp<{ index: undefined }>>('/');
  const [loggingOut, setLoggingOut] = useState(false);

  function showWelcome() {
    // Remove nested screens so Back cannot reopen a previous session.
    root.reset({ index: 0, routes: [{ name: 'index' }] });
  }

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logoutUser();
      showWelcome();
    } catch {
      setLoggingOut(false);
      Alert.alert('Could not log out', 'Please try again.');
    }
  }

  return { logout, loggingOut, showWelcome };
}
