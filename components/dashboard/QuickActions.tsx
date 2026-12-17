import { useTheme } from "@/context/ThemeContext";
import { useRouter } from "expo-router";
import {
  BadgeCheck,
  Banknote,
  GraduationCap,
  History,
  MoreHorizontal,
  Phone,
  ReceiptText,
  Smile,
  Tv,
  UsersRound,
  Wifi,
  Zap,
} from "lucide-react-native";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface QuickAction {
  id: string;
  label: string;
  Icon: React.ComponentType<{ size: number; color: string }>;
  route: string;
}

const primaryActions: QuickAction[] = [
  { id: "data", label: "Data", Icon: Wifi, route: "/data" },
  { id: "airtime", label: "Airtime", Icon: Phone, route: "/airtime" },
  {
    id: "subscription",
    label: "Call Sub",
    Icon: BadgeCheck,
    route: "/subscription",
  },
  {
    id: "airtime-to-cash",
    label: "Airtime to Cash",
    Icon: Banknote,
    route: "/airtime-to-cash",
  },
];

const moreActions: QuickAction[] = [
  { id: "smile", label: "Smile", Icon: Smile, route: "/smile" },
  {
    id: "electricity",
    label: "Electricity",
    Icon: Zap,
    route: "/electricity",
  },
  { id: "cable", label: "Cable TV", Icon: Tv, route: "/cable" },
  {
    id: "education",
    label: "Exam Pins",
    Icon: GraduationCap,
    route: "/education",
  },
  { id: "bills", label: "Bills", Icon: ReceiptText, route: "/pay-bills" },
  {
    id: "transactions",
    label: "Transactions",
    Icon: History,
    route: "/transactions",
  },
  {
    id: "referral",
    label: "Invite & Earn",
    Icon: UsersRound,
    route: "/referral",
  },
  {
    id: "more",
    label: "More",
    Icon: MoreHorizontal,
    route: "/more-services",
  },
];

export function QuickActions() {
  const router = useRouter();
  const { colors } = useTheme();

  React.useEffect(() => {
    void router.prefetch("/data");
    void router.prefetch("/smile" as any);
  }, [router]);

  const handlePress = (route: string) => {
    router.push(route as any);
  };

  const renderPrimaryAction = (action: QuickAction) => (
    <TouchableOpacity
      key={action.id}
      style={styles.primaryAction}
      onPress={() => handlePress(action.route)}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={action.label}
    >
      <View style={[styles.primaryIcon, { backgroundColor: colors.primary }]}>
        <action.Icon size={21} color="#FFFFFF" />
      </View>
      <Text
        style={[styles.primaryLabel, { color: colors.foreground }]}
        numberOfLines={2}
      >
        {action.label}
      </Text>
    </TouchableOpacity>
  );

  const renderMoreAction = (action: QuickAction) => (
    <TouchableOpacity
      key={action.id}
      style={styles.moreAction}
      onPress={() => handlePress(action.route)}
      activeOpacity={0.65}
      accessibilityRole="button"
      accessibilityLabel={action.label}
    >
      <action.Icon size={21} color={colors.textSecondary} />
      <Text
        style={[styles.moreLabel, { color: colors.foreground }]}
        numberOfLines={1}
      >
        {action.label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.primaryCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {primaryActions.map(renderPrimaryAction)}
      </View>

      <View
        style={[
          styles.moreCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            marginTop: 8,
          },
        ]}
      >
        {moreActions.map(renderMoreAction)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 8,
  },
  primaryCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: "#10251E",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  primaryAction: {
    width: "25%",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 3,
  },
  primaryIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryLabel: {
    width: "100%",
    minHeight: 26,
    fontSize: 11.5,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 13,
  },
  moreCard: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: "#10251E",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  moreAction: {
    width: "25%",
    minHeight: 70,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 2,
    paddingVertical: 7,
  },
  moreLabel: {
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
  },
});
