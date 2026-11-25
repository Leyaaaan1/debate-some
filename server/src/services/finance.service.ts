
import type { Purchase } from "../schemas.js";
import { analyze, peso, LIMITS } from "./finance.engine.js";
import { describeMemory } from "./memory.engine.js";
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

// The facts every voice sees: the advisers and the Judge.
// The facts every voice sees: the advisers and the Judge.
export function buildFacts(p: Purchase): string {
    const a = analyze(p);
    const lines: string[] = [];
    const unknown = "unknown (not provided)";

    lines.push(`Item: ${p.item}`);
    lines.push(`What the user needs it for (their own words): ${p.purpose}`);
    lines.push(`Listed price: ${peso(p.price)}`);

    if (a.isInstallment) {
        lines.push(`Payment: installment, ${peso(p.monthly!)} per month for ${p.months} months`);
        lines.push(`Total repayment: ${peso(a.totalCost)}`);
        lines.push(
            a.extraPaid > 0
                ? `Extra paid over the listed price: ${peso(a.extraPaid)} (${a.extraPct}% more)`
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
    if (a.emergencyFund == null) {
        lines.push(`Emergency fund (savings kept for emergencies): ${unknown}`);
    } else {
        lines.push(`Emergency fund (savings kept for emergencies, not for spending): ${peso(a.emergencyFund)}`);
        if (a.emergencyMonths != null) {
            lines.push(
                `The emergency fund covers about ${a.emergencyMonths.toFixed(1)} months of bills and expenses (3 to 6 months is a common goal)`
            );
        }
        if (a.spendable != null) {
            lines.push(`Savings the user can spend without touching the emergency fund: ${peso(a.spendable)}`);
        }
    }

    // ---------- Pay schedule ----------
    const payDays = [...(p.payDays ?? [])].sort((x, y) => x - y);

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

    if (a.isInstallment) {
        if (a.needsBothPaydays) {
            lines.push(`The monthly installment is bigger than the pay from a single payday`);
        }
        if (p.installmentDueDay != null) {
            lines.push(`The installment is due on day ${p.installmentDueDay} of each month`);
            const t = a.timing;
            if (t.known) {
                lines.push(
                    t.onPayday
                        ? `The due date falls on a payday`
                        : `The due date is about ${t.daysSincePayday} days after a payday and ${t.daysToNextPayday} days before the next one`
                );
                if (t.inDangerWindow) {
                    lines.push(
                        `That is inside petsa de peligro (the last ${LIMITS.paydayDangerDays} days before payday)`
                    );
                }
            }
        }
    }

    // ---------- Affordability ----------
    if (a.shareOfIncomePct != null) {
        lines.push(`Total cost as a share of one month's income: ${a.shareOfIncomePct}%`);
    }

    if (a.monthlyLeft != null) {
        lines.push(`Money left each month after bills (before this purchase): ${peso(a.monthlyLeft)}`);
        if (a.isInstallment && a.monthlyLeftAfter != null) {
            lines.push(`Money left each month after bills AND this installment: ${peso(a.monthlyLeftAfter)}`);
        } else if (a.monthsToSave != null) {
            lines.push(
                `Months needed to save the full price (counting current savings${a.emergencyFund != null ? ", but not the emergency fund" : ""}): ${a.monthsToSave}`
            );
        }
    }

    if (!a.isInstallment && a.cashLeft != null) {
        lines.push(
            `Savings left after paying cash: ${peso(a.cashLeft)} (negative means savings do not cover it)`
        );
        if (a.emergencyDip != null) {
            lines.push(
                a.emergencyDip > 0
                    ? `Paying cash would use ${peso(a.emergencyDip)} of the emergency fund`
                    : `Paying cash would not touch the emergency fund`
            );
        }
    }

    if (a.coverage != null && p.incomeLow != null && p.incomeHigh != null) {
        lines.push(
            `Income range the user gave (their own estimate): lowest ${peso(p.incomeLow)}, usual ${peso(p.income!)}, highest ${peso(p.incomeHigh)}`
        );
        lines.push(
            `In about ${Math.round(a.coverage * 10)} out of 10 imagined months, bills plus this installment are covered. This is an estimate based on the range the user gave`
        );
    }

    const memoryLines = describeMemory(p.memory, p.item);
    if (memoryLines.length) lines.push("", ...memoryLines);

    return lines.join("\n");
}
// The Judge sees the same facts plus the app's own checks.
// The advisers do not, so they do not just repeat a verdict.
export function buildJudgeFacts(p: Purchase): string {
    const a = analyze(p);
    const lines = [buildFacts(p), "", "App checks (calculated by the app from the numbers above, not by the user or an adviser):"];

    lines.push(`- Verdict limit from the numbers, for a non-essential purchase: ${a.verdictLimit}`);
    if (a.reasons.length) {
        for (const r of a.reasons) lines.push(`- Why: ${r.text}`);
    } else {
        lines.push(`- Why: no money problem found in the numbers`);
    }
    lines.push(
        a.missing.length
            ? `- Confidence limit: ${a.confidenceLimit} (unknown: ${a.missing.join(", ")})`
            : `- Confidence limit: ${a.confidenceLimit} (everything needed is known)`
    );

    return lines.join("\n");
}