import { useTheme } from "@/context/ThemeContext";
import { formatNumber } from "@/lib/format";
import { BlurView } from "expo-blur";
import { useRouter } from "expo-router";
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  CreditCard,
  Wifi,
} from "lucide-react-native";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

interface Transaction {
  id: string;
  type: "credit" | "debit";
  title: string;
  subtitle: string;
  amount: number;
  status: "success" | "pending" | "failed";
  iconType: "wifi" | "arrow-down" | "arrow-up" | "card";
  iconBgColor: string;
  iconColor: string;
}

interface RecentTransactionsProps {
  transactions: Transaction[];
  onSeeMore?: () => void;
  isBalanceVisible: boolean;
  onTransactionPress?: (transactionId: string) => void;
}

const iconMap = {
  wifi: Wifi,
  "arrow-down": ArrowDown,
  "arrow-up": ArrowUp,
  card: CreditCard,
};

export function RecentTransactions({
  transactions,
  onSeeMore,
  isBalanceVisible,
  onTransactionPress,
}: RecentTransactionsProps) {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const transaction = transactions[0];

  const handleTransactionPress = () => {
    if (!transaction) return;
    if (onTransactionPress) {
      onTransactionPress(transaction.id);
    } else {
      router.push(`/transaction-detail?id=${transaction.id}&from=home`);
    }
  };

  const handleSeeMore = () => {
    if (onSeeMore) onSeeMore();
    else router.push("/transactions");
  };

  const IconComponent = transaction
    ? iconMap[transaction.iconType] || CreditCard
    : CreditCard;

  return (
    <View style={styles.outerContainer}>
      <View style={styles.activityRow}>
        {transaction ? (
          <Pressable
            onPress={handleTransactionPress}
            style={styles.transactionPressable}
            accessibilityRole="button"
            accessibilityLabel={`Open transaction ${transaction.title}`}
          >
            <View
              style={[
                styles.txIcon,
                { backgroundColor: transaction.iconBgColor },
              ]}
            >
              <IconComponent size={16} color={transaction.iconColor} />
            </View>
            <Text
              style={[styles.txTitle, { color: colors.foreground }]}
              numberOfLines={1}
            >
              {transaction.title}
            </Text>
            <Text
              style={[
                styles.txAmount,
                {
                  color:
                    transaction.type === "credit"
                      ? "#2E7D32"
                      : colors.foreground,
                },
              ]}
              numberOfLines={1}
            >
              {transaction.type === "credit" ? "+" : "-"}₦
              {formatNumber(transaction.amount, 2)}
            </Text>
          </Pressable>
        ) : (
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            No recent transactions
          </Text>
        )}

        <Pressable
          onPress={handleSeeMore}
          style={styles.allTransactions}
          accessibilityRole="button"
          accessibilityLabel="View all transactions"
        >
          <Text
            style={[styles.allTransactionsText, { color: colors.foreground }]}
          >
            Transactions
          </Text>
          <ChevronRight size={16} color={colors.textSecondary} />
        </Pressable>
      </View>

      {!isBalanceVisible && (
        <BlurView
          intensity={20}
          style={styles.fullRowBlur}
          tint={isDark ? "dark" : "light"}
          experimentalBlurMethod="dimezisBlurView"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    marginHorizontal: 0,
    zIndex: 5,
  },
  activityRow: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  transactionPressable: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  txIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  txTitle: {
    flex: 1,
    minWidth: 0,
    fontSize: 11.5,
    fontWeight: "500",
  },
  txAmount: {
    fontSize: 11.5,
    fontWeight: "700",
  },
  allTransactions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 1,
  },
  allTransactionsText: {
    fontSize: 11,
    fontWeight: "600",
  },
  emptyText: {
    flex: 1,
    fontSize: 11,
  },
  fullRowBlur: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },
});
