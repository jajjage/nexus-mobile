// components/dashboard/BalanceCard.tsx
import { useTheme } from "@/context/ThemeContext";
import * as Clipboard from "expo-clipboard";
import { Copy, Eye, EyeOff, Plus } from "lucide-react-native";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { toast } from "sonner-native";

interface BalanceCardProps {
  balance: number;
  onAddMoney?: () => void;
  isBalanceVisible: boolean;
  onToggleBalance: () => void;
  virtualAccountNumber?: string;
  virtualAccountBankName?: string;
  virtualAccountName?: string;
}

export function BalanceCard({
  balance,
  onAddMoney,
  isBalanceVisible,
  onToggleBalance,
  virtualAccountNumber,
  virtualAccountBankName,
  virtualAccountName,
}: BalanceCardProps) {
  const { colors } = useTheme();

  const formatCurrency = (amount: number) => {
    return amount.toLocaleString("en-NG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const handleCopyVirtualAccount = async () => {
    if (!virtualAccountNumber) return;
    await Clipboard.setStringAsync(virtualAccountNumber);
    toast.success("Account number copied! 📋", {
      description: "Virtual Account Number copied to clipboard",
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.primary }]}>
      <View style={styles.headerRow}>
        <View style={styles.balanceDetails}>
          <Pressable style={styles.balanceLabel} onPress={onToggleBalance}>
            <Text style={styles.labelText}>Available Balance</Text>
            {isBalanceVisible ? (
              <Eye size={14} color="rgba(255,251,245,0.9)" />
            ) : (
              <EyeOff size={14} color="rgba(255,251,245,0.9)" />
            )}
          </Pressable>
          <Text style={styles.balanceAmount}>
            {isBalanceVisible ? `₦${formatCurrency(balance)}` : "*****"}
          </Text>
        </View>

        {onAddMoney && (
          <Pressable style={styles.addMoneyButton} onPress={onAddMoney}>
            <Plus size={14} color="#FFFBF5" />
            <Text style={styles.addMoneyText}>Add Money</Text>
          </Pressable>
        )}
      </View>

      {/* Compact copyable account reference */}
      {Boolean(virtualAccountNumber) && (
        <Pressable
          style={styles.prominentVaContainer}
          onPress={handleCopyVirtualAccount}
          accessibilityRole="button"
          accessibilityLabel={`Copy deposit account${virtualAccountName ? ` for ${virtualAccountName}` : ""}`}
        >
          <View style={styles.vaInfoLeft}>
            <Text style={styles.vaBankAndNumberText} numberOfLines={1}>
              {virtualAccountBankName
                ? `${virtualAccountBankName}  ·  `
                : "Deposit account  ·  "}
              <Text style={styles.vaNumberHighlight}>
                {virtualAccountNumber}
              </Text>
            </Text>
          </View>

          <View style={styles.copyBadge}>
            <Copy size={14} color="#FFFFFF" />
            <Text style={styles.copyBadgeText}>Copy</Text>
          </View>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 0,
    borderRadius: 16,
    zIndex: 10,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 42,
    marginBottom: 7,
  },
  balanceDetails: {
    flex: 1,
    gap: 2,
  },
  balanceLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  labelText: {
    color: "rgba(255,251,245,0.9)",
    fontSize: 11,
    fontWeight: "500",
  },
  addMoneyButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    height: 29,
    paddingHorizontal: 9,
    borderRadius: 9999,
    gap: 4,
  },
  addMoneyText: {
    color: "#FFFBF5",
    fontSize: 10,
    fontWeight: "600",
  },
  balanceAmount: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
  },
  prominentVaContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(0, 0, 0, 0.25)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  vaInfoLeft: {
    flex: 1,
  },
  vaBankAndNumberText: {
    color: "rgba(255, 255, 255, 0.9)",
    fontSize: 10,
    fontWeight: "500",
  },
  vaNumberHighlight: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  copyBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
  },
  copyBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
});
