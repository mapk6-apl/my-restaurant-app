import React from 'react';
import {
    Pressable,
    Text,
    StyleSheet,
    ActivityIndicator,
    ViewStyle,
    TextStyle,
} from 'react-native';

interface PrimaryButtonProps {
    title: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'danger' | 'outline';
    disabled?: boolean;
    isLoading?: boolean;
    style?: ViewStyle;
    textStyle?: TextStyle;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
    title,
    onPress,
    variant = 'primary',
    disabled = false,
    isLoading = false,
    style,
    textStyle,
}) => {
    const getButtonStyles = (): ViewStyle[] => {
        const baseStyles: ViewStyle[] = [styles.button];

        switch (variant) {
            case 'secondary':
                baseStyles.push(styles.secondaryButton);
                break;
            case 'danger':
                baseStyles.push(styles.dangerButton);
                break;
            case 'outline':
                baseStyles.push(styles.outlineButton);
                break;
            default:
                baseStyles.push(styles.primaryButton);
                break;
        }

        if (disabled || isLoading) {
            baseStyles.push(styles.disabledButton);
        }

        if (style) {
            baseStyles.push(style);
        }

        return baseStyles;
    };

    const getTextStyles = (): TextStyle[] => {
        const baseStyles: TextStyle[] = [styles.buttonText];

        if (variant === 'outline') {
            baseStyles.push(styles.outlineButtonText);
        }

        if (textStyle) {
            baseStyles.push(textStyle);
        }

        return baseStyles;
    };

    return (
        <Pressable
            style={({ pressed }) => [
                ...getButtonStyles(),
                pressed && !disabled && !isLoading ? styles.pressed : null,
            ]}
            onPress={onPress}
            disabled={disabled || isLoading}
        >
            {isLoading ? (
                <ActivityIndicator
                    size="small"
                    color={variant === 'outline' ? '#0F172A' : '#FFFFFF'}
                />
            ) : (
                <Text style={getTextStyles()}>{title}</Text>
            )}
        </Pressable>
    );
};

const styles = StyleSheet.create({
  button: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    flexDirection: 'row',
  },
  primaryButton: {
    backgroundColor: '#0F172A',
  },
  secondaryButton: {
    backgroundColor: '#38BDF8',
  },
  dangerButton: {
    backgroundColor: '#EF4444',
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#0F172A',
  },
  disabledButton: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  outlineButtonText: {
    color: '#0F172A',
  },
});
