import type { Purchase } from "../schemas";

const peso = (n: number) =>
    (n < 0 ? "-" : "") + "₱" + Math.abs(Math.round(n)).toLocaleString("en-US");

const ordinal = (n: number) => {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
const FREQUENCY: Record<NonNullable<Purchase["payFrequency"]>, string> = {
    monthly: "once a month",
    semi_monthly: "twice a month",
    weekly: "every week",
    irregular: "irregular (changes from month to month)",
};

const gapDays = (from: number, to: number) =>
    ((Math.min(to, 30) - Math.min(from, 30)) % 30 + 30) % 30;

export function buildFacts(p: Purchase): string {
    const lines: string[] = [];
    const unknown = "unknown (not provided)";

    lines.push(`Item: ${p.item}`);
    lines.push(`What the user needs it for (their own words): ${p.purpose}`);
    lines.push(`Listed price: ${peso(p.price)}`);

    const isInstallment = p.payment === "installment" && !!p.monthly && !!p.months;
    let totalCost = p.price;

    if (isInstallment) {
        totalCost = p.monthly! * p.months!;
        const extra = totalCost - p.price;
        lines.push(`Payment: installment, ${peso(p.monthly!)} per month for ${p.months} months`);
        lines.push(`Total repayment: ${peso(totalCost)}`);
        lines.push(
            extra > 0
                ? `Extra paid over the listed price: ${peso(extra)} (${Math.round((extra / p.price) * 100)}% more)`
                : `Extra paid over the listed price: none`
        );
        lines.push(`Interest rate and fees: unknown unless stated above`);
    } else {
        lines.push(`Payment: cash, full price paid now`);
    }

    lines.push(`Monthly take-home income: ${p.income != null ? peso(p.income) : unknown}`);
    lines.push(`Money available now (savings or cash): ${p.savings != null ? peso(p.savings) : unknown}`);
    lines.push(
        `Monthly bills and expenses (including existing loans): ${p.expenses != null ? peso(p.expenses) : unknown}`
    );

    // ---------- Emergency fund ----------
    // It can never be more than the savings the user actually has.
    const emergency =
        p.emergencyFund != null
            ? p.savings != null
                ? Math.min(p.emergencyFund, p.savings)
                : p.emergencyFund
            : null;
    // Savings that are free to spend. If we know the emergency fund, subtract it.
    const spendable =
        p.savings != null ? (emergency != null ? Math.max(p.savings - emergency, 0) : p.savings) : null;

    if (emergency == null) {
        lines.push(`Emergency fund (savings kept for emergencies): ${unknown}`);
    } else {
        lines.push(`Emergency fund (savings kept for emergencies, not for spending): ${peso(emergency)}`);
        if (p.expenses != null && p.expenses > 0) {
            lines.push(
                `The emergency fund covers about ${(emergency / p.expenses).toFixed(1)} months of bills and expenses (3 to 6 months is a common goal)`
            );
        }
        if (spendable != null) {
            lines.push(`Savings the user can spend without touching the emergency fund: ${peso(spendable)}`);
        }
    }

    // ---------- Pay schedule ----------
    const payDays = [...(p.payDays ?? [])].sort((a, b) => a - b);

    if (p.payFrequency == null) {
        lines.push(`Pay schedule: ${unknown}`);
    } else {
        const dayText = payDays.length ? ` (paid on the ${payDays.map(ordinal).join(" and ")})` : "";
        lines.push(`Pay schedule: ${FREQUENCY[p.payFrequency]}${dayText}`);
        if (p.payFrequency === "irregular") {
            lines.push(`Because income is irregular, the monthly income figure is only an estimate`);
        }
        if (p.payFrequency === "semi_monthly" && p.income != null) {
            lines.push(`Each payday brings in about ${peso(p.income / 2)} (if both paydays are equal)`);
        }
    }

    if (isInstallment) {
        if (p.payFrequency === "semi_monthly" && p.income != null && p.monthly! > p.income / 2) {
            lines.push(`The monthly installment is bigger than the pay from a single payday`);
        }
        if (p.installmentDueDay != null) {
            lines.push(`The installment is due on day ${p.installmentDueDay} of each month`);
            const canCompare =
                (p.payFrequency === "monthly" || p.payFrequency === "semi_monthly") && payDays.length > 0;
            if (canCompare) {
                const since = Math.min(...payDays.map((d) => gapDays(d, p.installmentDueDay!)));
                const until = Math.min(...payDays.map((d) => gapDays(p.installmentDueDay!, d)));
                lines.push(
                    since === 0
                        ? `The due date falls on a payday`
                        : `The due date is about ${since} days after a payday and ${until} days before the next one`
                );
            }
        }
    }

    // ---------- Affordability ----------
    if (p.income != null && p.income > 0) {
        lines.push(
            `Total cost as a share of one month's income: ${Math.round((totalCost / p.income) * 100)}%`
        );
    }

    // Savings we count toward the purchase: not the emergency fund.
    const saved = spendable ?? p.savings ?? 0;

    if (p.income != null && p.expenses != null) {
        const left = p.income - p.expenses;
        lines.push(`Money left each month after bills (before this purchase): ${peso(left)}`);
        if (isInstallment) {
            lines.push(
                `Money left each month after bills AND this installment: ${peso(left - p.monthly!)}`
            );
        } else if (left > 0 && p.price > saved) {
            const months = Math.ceil((p.price - saved) / left);
            lines.push(
                `Months needed to save the full price (counting current savings${emergency != null ? ", but not the emergency fund" : ""}): ${months}`
            );
        }
    }

    if (!isInstallment && p.savings != null) {
        lines.push(
            `Savings left after paying cash: ${peso(p.savings - p.price)} (negative means savings do not cover it)`
        );
        if (emergency != null && spendable != null) {
            const dip = Math.min(Math.max(p.price - spendable, 0), emergency);
            lines.push(
                dip > 0
                    ? `Paying cash would use ${peso(dip)} of the emergency fund`
                    : `Paying cash would not touch the emergency fund`
            );
        }
    }

    return lines.join("\n");
}