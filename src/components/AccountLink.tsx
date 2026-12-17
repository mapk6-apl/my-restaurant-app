import { useRouter } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { typography } from '../theme';

type Props = { signUp?: boolean; disabled?: boolean; fromWelcome?: boolean };

export function AccountLink({ signUp, disabled, fromWelcome }: Props) {
  const router = useRouter();
  const destination = signUp ? '/(auth)/register' : '/(auth)/login';

  return (
    <Pressable
      accessibilityRole="link"
      disabled={disabled}
      onPress={() => fromWelcome ? router.push(destination) : router.replace(destination)}
      style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={typography.caption}>
        {signUp ? 'No account? ' : 'Already have an account? '}
        <Text style={[typography.label, { textDecorationLine: 'underline' }]}>
          {signUp ? 'Sign up' : 'Sign in'}
        </Text>
      </Text>
    </Pressable>
  );
}
