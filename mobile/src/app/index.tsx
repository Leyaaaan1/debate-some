import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { API_URL } from "../config";
import { colors } from "../theme";
import { styles } from "../styles/home.styles";
import type { Purchase } from "../types";

type PaymentType = "cash" | "installment";

const toNum = (s: string) => Number(s.replace(/,/g, "").trim());
const optNum = (s: string) => (s.trim() === "" ? null : toNum(s));
const peso = (n: number) =>
  "₱" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  numeric?: boolean;
  multiline?: boolean;
  prefix?: string;
  hint?: string;
};

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  numeric,
  multiline,
  prefix,
  hint,
}: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, multiline && styles.inputWrapMulti]}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          style={[styles.input, multiline && styles.inputMulti]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          keyboardType={numeric ? "numeric" : "default"}
          multiline={multiline}
        />
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export default function Home() {
  const router = useRouter();
  const [serverOk, setServerOk] = useState<boolean | null>(null);

  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [item, setItem] = useState("");
  const [price, setPrice] = useState("");
  const [purpose, setPurpose] = useState("");

  const [payment, setPayment] = useState<PaymentType>("cash");
  const [monthly, setMonthly] = useState("");
  const [months, setMonths] = useState("");

  const [income, setIncome] = useState("");
  const [savings, setSavings] = useState("");
  const [expenses, setExpenses] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((r) => setServerOk(r.ok))
      .catch(() => setServerOk(false));
  }, []);

  async function pickScreenshot() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7,
    });
    if (!result.canceled) {
      setScreenshot(result.assets[0].uri);
    }
  }

  const priceNum = toNum(price);
  const monthlyNum = toNum(monthly);
  const monthsNum = toNum(months);
  const installmentTotal =
    payment === "installment" && monthlyNum > 0 && monthsNum > 0
      ? monthlyNum * monthsNum
      : null;
  const extraCost =
    installmentTotal !== null && priceNum > 0 ? installmentTotal - priceNum : null;

  function startDebate() {
    if (!item.trim() || !purpose.trim() || !(priceNum > 0)) {
      Alert.alert("Missing info", "Please fill in the item, price, and purpose.");
      return;
    }
    if (payment === "installment" && !(monthlyNum > 0 && monthsNum > 0)) {
      Alert.alert("Missing info", "Please enter the monthly payment and number of months.");
      return;
    }

    const money = {
      income: optNum(income),
      savings: optNum(savings),
      expenses: optNum(expenses),
    };
    if (Object.values(money).some((v) => v !== null && !(v >= 0))) {
      Alert.alert("Check your numbers", "Income, savings, and expenses must be numbers.");
      return;
    }

    const purchase: Purchase = {
      item: item.trim(),
      price: priceNum,
      purpose: purpose.trim(),
      payment,
      monthly: payment === "installment" ? monthlyNum : null,
      months: payment === "installment" ? monthsNum : null,
      ...money,
    };

    router.push({
      pathname: "/debate",
      params: { data: JSON.stringify(purchase) },
    });
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {/* Header */}
      <View>
        <View style={[styles.statusPill, serverOk === false && styles.statusPillBad]}>
          <Text style={[styles.statusText, serverOk === false && styles.statusTextBad]}>
            {serverOk === null
              ? "Checking server…"
              : serverOk
                ? "Server connected ✓"
                : "Server not reachable ✗"}
          </Text>
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <Text style={styles.title}>Should I buy it?</Text>
        <Text style={styles.subtitle}>
          Tell us what you want. Two advisers will argue it out, then a judge decides.
        </Text>
      </View>

      {/* Product */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>The product</Text>

        {screenshot ? (
          <View>
            <Image source={{ uri: screenshot }} style={styles.preview} resizeMode="cover" />
            <View style={styles.previewActions}>
              <Pressable onPress={pickScreenshot}>
                <Text style={styles.linkText}>Change</Text>
              </Pressable>
              <Pressable onPress={() => setScreenshot(null)}>
                <Text style={[styles.linkText, styles.linkTextDanger]}>Remove</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable style={styles.dropzone} onPress={pickScreenshot}>
            <Text style={styles.dropIcon}>📷</Text>
            <Text style={styles.dropTitle}>Add a screenshot</Text>
            <Text style={styles.dropHint}>
              Optional. A screenshot from Shopee, Lazada, or TikTok Shop.
            </Text>
          </Pressable>
        )}

        <Field
          label="What do you want to buy?"
          value={item}
          onChangeText={setItem}
          placeholder="e.g. Gaming laptop"
        />
        <Field
          label="Price"
          value={price}
          onChangeText={setPrice}
          placeholder="35,000"
          numeric
          prefix="₱"
        />
        <Field
          label="What do you need it for?"
          value={purpose}
          onChangeText={setPurpose}
          placeholder="e.g. School projects and video editing"
          multiline
        />
      </View>

      {/* Payment */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>How will you pay?</Text>
        <View style={styles.segment}>
          {(["cash", "installment"] as PaymentType[]).map((p) => (
            <Pressable
              key={p}
              onPress={() => setPayment(p)}
              style={[styles.segmentItem, payment === p && styles.segmentItemActive]}
            >
              <Text style={[styles.segmentText, payment === p && styles.segmentTextActive]}>
                {p === "cash" ? "Cash" : "Installment"}
              </Text>
            </Pressable>
          ))}
        </View>

        {payment === "installment" && (
          <>
            <Field
              label="Monthly payment"
              value={monthly}
              onChangeText={setMonthly}
              placeholder="3,200"
              numeric
              prefix="₱"
            />
            <Field
              label="Number of months"
              value={months}
              onChangeText={setMonths}
              placeholder="12"
              numeric
            />
            {installmentTotal !== null && (
              <View style={styles.totalBox}>
                <Text style={styles.totalLabel}>You would pay in total</Text>
                <Text style={styles.totalValue}>{peso(installmentTotal)}</Text>
                {extraCost !== null && extraCost > 0 && (
                  <Text style={styles.totalExtra}>
                    {peso(extraCost)} more than the listed price
                  </Text>
                )}
              </View>
            )}
          </>
        )}
      </View>

      {/* Money */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your money</Text>
        <Text style={styles.cardNote}>
          Optional, but the more you share, the better the debate. Skip anything you would
          rather not share.
        </Text>
        <Field
          label="Monthly income (take-home)"
          value={income}
          onChangeText={setIncome}
          placeholder="25,000"
          numeric
          prefix="₱"
        />
        <Field
          label="Money you have right now"
          value={savings}
          onChangeText={setSavings}
          placeholder="10,000"
          numeric
          prefix="₱"
          hint="Savings or cash you could use."
        />
        <Field
          label="Monthly bills and expenses"
          value={expenses}
          onChangeText={setExpenses}
          placeholder="15,000"
          numeric
          prefix="₱"
          hint="Rent, food, transport, loans, and so on."
        />
      </View>

      <Pressable style={styles.button} onPress={startDebate}>
        <Text style={styles.buttonText}>Start debate</Text>
      </Pressable>
      <Text style={styles.footnote}>The final decision is always yours.</Text>
    </ScrollView>
  );
}