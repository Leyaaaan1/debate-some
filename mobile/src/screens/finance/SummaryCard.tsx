import { StyleSheet, View } from "react-native";
import { AppText, Card } from "../../components";
import { colors } from "../../theme";
import type { FinanceSummary } from "../../types";
import { formatPeso } from "../../utils/numbers";

type LineProps = { label: string; value: string; strong?: boolean; negative?: boolean };

function Line({ label, value, strong, negative }: LineProps) {
  return (
    <View style={styles.line}>
      <AppText variant={strong ? "bodyStrong" : "body"} color="textSecondary">
        {label}
      </AppText>
      <AppText variant={strong ? "bodyStrong" : "body"} color={negative ? "danger" : "text"}>
        {value}
      </AppText>
    </View>
  );
}

export function SummaryCard({ summary }: { summary: FinanceSummary }) {
  return (
    <Card style={styles.card}>
      <AppText variant="subheading">Your month at a glance</AppText>
      <Line label="Money coming in" value={formatPeso(summary.monthlyIncome)} />
      <Line label="Expenses" value={formatPeso(summary.monthlyExpenses)} />
      <Line label="Bills" value={formatPeso(summary.monthlyBills)} />
      <Line label="Loan payments" value={formatPeso(summary.monthlyLoans)} />
      <Line
        label="Left over each month"
        value={formatPeso(summary.leftover)}
        strong
        negative={summary.leftover < 0}
      />
      {summary.savings !== null ? <Line label="Savings" value={formatPeso(summary.savings)} /> : null}
      {!summary.hasIncome ? (
        <AppText variant="caption" color="textSecondary">
          Add your income so the advice can fit your real situation.
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.primaryTint, borderColor: colors.primaryTintPressed },
  line: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
});
