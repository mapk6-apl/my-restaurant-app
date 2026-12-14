import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { CustomInput } from '../../components/CustomInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { loginUser } from '../../services/authService';
import { validateEmail, validatePassword } from '../../utils/validation';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

    const handleLogin = async () => {
    // 1. Run local input validation
    const eError = validateEmail(email);
    const pError = validatePassword(password);
    setEmailError(eError);
    setPasswordError(pError);

    if (eError || pError) {
      return;
    }

    setIsLoading(true);
    try {
      // 2. Authenticate with Firebase & retrieve user role from Firestore
      const user = await loginUser(email, password);

      // 3. Route user based on their assigned role
      if (user.role === 'admin') {
        router.replace('/(admin)/dashboard');
      } else {
        router.replace('/(customer)');
      }
    } catch (error: any) {
      Alert.alert('Login Failed', error.message || 'Invalid credentials.');
    } finally {
      setIsLoading(false);
    }
  };
