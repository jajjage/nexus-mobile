import { useTheme } from "@/context/ThemeContext";
import { airtimeToCashService } from "@/services/airtime-to-cash.service";
import type {
  AirtimeNetwork,
  AirtimeToCashQuote,
  AirtimeToCashRequest,
} from "@/types/airtime-to-cash.types";
import { useMutation, useQuery } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import { Stack } from "expo-router";
import { Check, Copy, RefreshCw } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { toast } from "sonner-native";

const money = (amount: number) =>
  `₦${amount.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const labels: Record<string, string> = {
  pending_airtime: "Waiting for airtime",
  airtime_received: "Airtime received",
  payout_processing: "Payout processing",
  settled: "Settled",
  rejected: "Rejected",
};

export default function AirtimeToCashScreen() {
  const { colors } = useTheme();
  const [network, setNetwork] = useState<AirtimeNetwork | "">("");
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState<AirtimeToCashQuote | null>(null);
  const [step, setStep] = useState<"quote" | "bank" | "review" | "submitted">(
    "quote",
  );
  const [bankName, setBankName] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [result, setResult] = useState<AirtimeToCashRequest | null>(null);
  const [copied, setCopied] = useState(false);
  const networks = useQuery({
    queryKey: ["airtime-to-cash", "networks"],
    queryFn: airtimeToCashService.getNetworks,
  });
  const history = useQuery({
    queryKey: ["airtime-to-cash", "requests"],
    queryFn: () => airtimeToCashService.getRequests(),
  });
  const quoteMutation = useMutation({
    mutationFn: () =>
      airtimeToCashService.quote(network as AirtimeNetwork, Number(amount)),
  });
  const acceptMutation = useMutation({
    mutationFn: airtimeToCashService.acceptQuote,
  });
  const createMutation = useMutation({
    mutationFn: airtimeToCashService.createRequest,
  });

  useEffect(() => {
    let current = true;
    setQuote(null);
    if (!network || !amount || Number(amount) <= 0) return;
    const timer = setTimeout(
      () =>
        quoteMutation.mutate(undefined, {
          onSuccess: (nextQuote) => {
            if (current) setQuote(nextQuote);
          },
          onError: () => {
            if (current) setQuote(null);
          },
        }),
      350,
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
    // Refresh the server quote whenever either user input changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [network, amount]);

  const accept = () => {
    if (!quote) return;
    acceptMutation.mutate(quote.id, {
      onSuccess: (accepted) => {
        setQuote(accepted);
        setStep("bank");
      },
      onError: async (error: any) => {
        setQuote(null);
        const message =
          error?.response?.data?.message || "Unable to accept quote";
        if (
          /quote expired|quote.*unavailable|network is no longer available/i.test(
            message,
          )
        ) {
          await networks.refetch();
          quoteMutation.mutate(undefined, {
            onSuccess: (refreshedQuote) => {
              setQuote(refreshedQuote);
              toast.error(
                "Your quote expired. Review and accept the refreshed quote.",
              );
            },
            onError: () => {
              setNetwork("");
              toast.error(
                "The offer changed. Choose an available network and request a new quote.",
              );
            },
          });
        } else {
          toast.error(message);
        }
      },
    });
  };

  const submit = () => {
    if (!quote) return;
    const idempotencyKey = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    createMutation.mutate(
      {
        quoteId: quote.id,
        acceptedQuote: true,
        bankName: bankName.trim(),
        bankCode: bankCode.trim() || undefined,
        accountName: accountName.trim(),
        accountNumber,
        idempotencyKey,
      },
      {
        onSuccess: (request) => {
          setResult(request);
          setStep("submitted");
          void history.refetch();
          toast.success("Airtime to Cash request submitted");
        },
        onError: async (error: any) => {
          const message =
            error?.response?.data?.message || "Unable to submit your request";
          if (/quote expired|network is no longer available/i.test(message)) {
            setStep("quote");
            setQuote(null);
            await networks.refetch();
            if (/network is no longer available/i.test(message)) {
              setNetwork("");
              toast.error(
                "That network is no longer available. Choose another network.",
              );
            } else {
              quoteMutation.mutate(undefined, {
                onSuccess: (refreshedQuote) => {
                  setQuote(refreshedQuote);
                  toast.error(
                    "Your quote expired. Review and accept the refreshed quote before continuing.",
                  );
                },
                onError: () =>
                  toast.error(
                    "Your quote expired. Choose a network and request a new quote.",
                  ),
              });
            }
          } else {
            toast.error(message);
          }
        },
      },
    );
  };

  const copyNumber = async () => {
    if (!quote) return;
    await Clipboard.setStringAsync(quote.destinationPhone);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const inputStyle = [
    styles.input,
    {
      color: colors.foreground,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
  ];
  const cardStyle = [
    styles.card,
    { backgroundColor: colors.card, borderColor: colors.border },
  ];
  const textStyle = { color: colors.foreground };
  const buttonStyle = { backgroundColor: colors.primary };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={["bottom"]}
    >
      <Stack.Screen options={{ title: "Airtime to Cash", headerShown: true }} />
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.title, textStyle]}>
            Exchange airtime for cash
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Choose a network and amount to see your bank payout.
          </Text>
          {step === "quote" && (
            <View style={cardStyle}>
              <Text style={[styles.sectionTitle, textStyle]}>
                Get your quote
              </Text>
              <Text style={[styles.label, textStyle]}>Mobile network</Text>
              <View style={styles.networks}>
                {(networks.data ?? []).map((item) => (
                  <TouchableOpacity
                    key={item.network}
                    onPress={() => setNetwork(item.network)}
                    style={[
                      styles.networkChip,
                      {
                        borderColor:
                          network === item.network
                            ? colors.primary
                            : colors.border,
                        backgroundColor:
                          network === item.network
                            ? `${colors.primary}20`
                            : colors.card,
                      },
                    ]}
                  >
                    <Text style={[styles.networkText, textStyle]}>
                      {item.displayName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={[styles.label, textStyle]}>Airtime amount (₦)</Text>
              <TextInput
                accessibilityLabel="Airtime amount"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
                placeholder="e.g. 1000"
                placeholderTextColor={colors.textSecondary}
                style={inputStyle}
              />
              {network &&
                networks.data?.find((item) => item.network === network) && (
                  <Text style={{ color: colors.textSecondary }}>
                    Accepted amounts:{" "}
                    {money(
                      networks.data.find((item) => item.network === network)!
                        .minimumAmount,
                    )}
                    –
                    {money(
                      networks.data.find((item) => item.network === network)!
                        .maximumAmount,
                    )}
                  </Text>
                )}
              {quoteMutation.isPending && (
                <ActivityIndicator color={colors.primary} />
              )}
              {quote && (
                <View
                  style={[styles.quote, { backgroundColor: colors.background }]}
                >
                  <Text style={textStyle}>
                    Airtime to send:{" "}
                    <Text style={styles.bold}>
                      {money(quote.airtimeAmount)}
                    </Text>
                  </Text>
                  <Text style={textStyle}>
                    Rate:{" "}
                    <Text style={styles.bold}>{quote.payoutPercent}%</Text>
                  </Text>
                  <Text style={[styles.payout, { color: colors.primary }]}>
                    You receive {money(quote.payoutAmount)}
                  </Text>
                </View>
              )}
              <TouchableOpacity
                disabled={!quote || acceptMutation.isPending}
                onPress={accept}
                style={[
                  styles.button,
                  buttonStyle,
                  (!quote || acceptMutation.isPending) && styles.disabled,
                ]}
              >
                <Text style={styles.buttonText}>
                  {acceptMutation.isPending
                    ? "Accepting…"
                    : "Accept quote and continue"}
                </Text>
              </TouchableOpacity>
            </View>
          )}
          {step === "bank" && quote && (
            <View style={cardStyle}>
              <Text style={[styles.sectionTitle, textStyle]}>
                Send airtime and add bank details
              </Text>
              <Text style={[styles.subtitle, textStyle]}>
                Send exactly {money(quote.airtimeAmount)} of {quote.displayName}{" "}
                airtime. We verify receipt before paying{" "}
                {money(quote.payoutAmount)}.
              </Text>
              <View
                style={[
                  styles.destination,
                  { backgroundColor: `${colors.primary}18` },
                ]}
              >
                <View>
                  <Text style={[styles.label, textStyle]}>Send airtime to</Text>
                  <Text
                    selectable
                    style={[styles.destinationNumber, textStyle]}
                  >
                    {quote.destinationPhone}
                  </Text>
                  <Text style={textStyle}>{quote.displayName}</Text>
                </View>
                <TouchableOpacity
                  onPress={copyNumber}
                  accessibilityLabel="Copy destination number"
                >
                  {copied ? (
                    <Check size={22} color={colors.primary} />
                  ) : (
                    <Copy size={22} color={colors.primary} />
                  )}
                </TouchableOpacity>
              </View>
              <Text style={[styles.label, textStyle]}>Bank name</Text>
              <TextInput
                accessibilityLabel="Bank name"
                value={bankName}
                onChangeText={setBankName}
                style={inputStyle}
              />
              <Text style={[styles.label, textStyle]}>
                Bank code (optional)
              </Text>
              <TextInput
                accessibilityLabel="Bank code"
                value={bankCode}
                onChangeText={setBankCode}
                style={inputStyle}
              />
              <Text style={[styles.label, textStyle]}>Account name</Text>
              <TextInput
                accessibilityLabel="Account name"
                value={accountName}
                onChangeText={setAccountName}
                style={inputStyle}
              />
              <Text style={[styles.label, textStyle]}>
                10-digit account number
              </Text>
              <TextInput
                accessibilityLabel="Account number"
                keyboardType="number-pad"
                maxLength={10}
                value={accountNumber}
                onChangeText={(value) =>
                  setAccountNumber(value.replace(/\D/g, "").slice(0, 10))
                }
                style={inputStyle}
              />
              <View style={styles.row}>
                <TouchableOpacity
                  onPress={() => setStep("quote")}
                  style={[
                    styles.button,
                    styles.secondaryButton,
                    { borderColor: colors.border },
                  ]}
                >
                  <Text style={textStyle}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setStep("review")}
                  disabled={
                    accountNumber.length !== 10 ||
                    !bankName.trim() ||
                    !accountName.trim()
                  }
                  style={[styles.button, buttonStyle, styles.flex]}
                >
                  <Text style={styles.buttonText}>Review request</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          {step === "review" && quote && (
            <View style={cardStyle}>
              <Text style={[styles.sectionTitle, textStyle]}>
                Review your request
              </Text>
              <Text style={textStyle}>Network: {quote.displayName}</Text>
              <Text style={textStyle}>
                Send airtime to: {quote.destinationPhone}
              </Text>
              <Text style={textStyle}>
                Airtime amount: {money(quote.airtimeAmount)}
              </Text>
              <Text style={[styles.bold, textStyle]}>
                Cash payout: {money(quote.payoutAmount)}
              </Text>
              <Text style={textStyle}>Bank: {bankName}</Text>
              <Text style={textStyle}>Account name: {accountName}</Text>
              <Text style={textStyle}>Account number: {accountNumber}</Text>
              <Text style={{ color: colors.textSecondary }}>
                Submit after you have sent the stated airtime to our number.
              </Text>
              <View style={styles.row}>
                <TouchableOpacity
                  onPress={() => setStep("bank")}
                  style={[
                    styles.button,
                    styles.secondaryButton,
                    { borderColor: colors.border },
                  ]}
                >
                  <Text style={textStyle}>Edit details</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={submit}
                  disabled={createMutation.isPending}
                  style={[styles.button, buttonStyle, styles.flex]}
                >
                  <Text style={styles.buttonText}>
                    {createMutation.isPending
                      ? "Submitting…"
                      : "I have sent the airtime"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          {step === "submitted" && result && (
            <View style={cardStyle}>
              <Text style={[styles.sectionTitle, textStyle]}>
                Request submitted
              </Text>
              <Text style={textStyle}>
                Reference: <Text style={styles.bold}>{result.reference}</Text>
              </Text>
              <Text style={textStyle}>Status: {labels[result.status]}</Text>
              <Text style={textStyle}>
                Expected payout: {money(result.payoutAmount)}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setStep("quote");
                  setQuote(null);
                  setAmount("");
                  setNetwork("");
                  setResult(null);
                }}
                style={[styles.button, buttonStyle]}
              >
                <Text style={styles.buttonText}>Start another request</Text>
              </TouchableOpacity>
            </View>
          )}
          <View style={cardStyle}>
            <View style={styles.row}>
              <Text style={[styles.sectionTitle, textStyle, styles.flex]}>
                Your requests
              </Text>
              <TouchableOpacity
                onPress={() => void history.refetch()}
                accessibilityLabel="Refresh requests"
              >
                <RefreshCw size={19} color={colors.primary} />
              </TouchableOpacity>
            </View>
            {history.isLoading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (history.data?.requests ?? []).length === 0 ? (
              <Text style={{ color: colors.textSecondary }}>
                No Airtime to Cash requests yet.
              </Text>
            ) : (
              history.data?.requests.map((item) => (
                <View
                  key={item.id}
                  style={[styles.historyItem, { borderColor: colors.border }]}
                >
                  <Text style={[styles.bold, textStyle]}>
                    {item.reference} · {item.displayName}
                  </Text>
                  <Text style={textStyle}>
                    {money(item.airtimeAmount)} → {money(item.payoutAmount)}
                  </Text>
                  <Text style={{ color: colors.textSecondary }}>
                    {item.bankName} · {item.accountNumber}
                  </Text>
                  <Text style={[styles.bold, { color: colors.primary }]}>
                    {labels[item.status]}
                  </Text>
                  {item.rejectionReason && (
                    <Text style={{ color: colors.destructive }}>
                      {item.rejectionReason}
                    </Text>
                  )}
                  {item.events?.map((event, index) => (
                    <Text
                      key={`${event.createdAt}-${index}`}
                      style={{ color: colors.textSecondary, fontSize: 12 }}
                    >
                      {new Date(event.createdAt).toLocaleString()} ·{" "}
                      {labels[event.toStatus]}
                    </Text>
                  ))}
                </View>
              ))
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, gap: 16 },
  title: { fontSize: 24, fontWeight: "700" },
  subtitle: { fontSize: 14 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  sectionTitle: { fontSize: 18, fontWeight: "700" },
  label: { fontSize: 14, fontWeight: "600", marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  networks: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  networkChip: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  networkText: { fontSize: 14, fontWeight: "600" },
  quote: { padding: 14, borderRadius: 12, gap: 8 },
  payout: { fontSize: 18, fontWeight: "700", marginTop: 4 },
  bold: { fontWeight: "700" },
  button: {
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 4,
  },
  buttonText: { color: "#fff", fontWeight: "700" },
  disabled: { opacity: 0.5 },
  destination: {
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  destinationNumber: { fontSize: 22, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  flex: { flex: 1 },
  secondaryButton: { borderWidth: 1 },
  historyItem: { borderTopWidth: 1, paddingTop: 10, gap: 3 },
});
