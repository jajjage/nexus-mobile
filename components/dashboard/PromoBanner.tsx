// components/dashboard/PromoBanner.tsx
// Following HOME_PAGE_GUIDE.md specifications
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

interface PromoBannerProps {
  variant: "savings" | "cashback";
  onPress?: () => void;
}

export function PromoBanner({ variant, onPress }: PromoBannerProps) {
  const { colors, isDark } = useTheme();

  const config = {
    savings: {
      title: "Save & Secure",
      description: "Enjoy Cashback on Every Transaction.",
      buttonText: "Start Earning",
      backgroundColor: isDark ? "#0D3B66" : "#E3F2FD",
      accentColor: isDark ? "#64B5F6" : "#1565C0",
    },
    cashback: {
      title: "Unlimited Cashback",
      description: "Get up to 5% cashback on all your transactions this month!",
      buttonText: "Learn More",
      backgroundColor: isDark ? "#1B4332" : "#E8F5E9",
      accentColor: isDark ? "#81C784" : "#2E7D32",
    },
  };

  const { title, description, buttonText, backgroundColor, accentColor } =
    config[variant];

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <Text style={[styles.title, { color: accentColor }]}>{title}</Text>
      <Text style={[styles.description, { color: colors.textSecondary }]}>
        {description}
      </Text>
      <Pressable
        style={[styles.button, { backgroundColor: accentColor }]}
        onPress={onPress}
      >
        <Text style={styles.buttonText}>{buttonText}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 5,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 3,
  },
  description: {
    fontSize: 12,
    marginBottom: 10,
    lineHeight: 16,
  },
  button: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 7,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
});
