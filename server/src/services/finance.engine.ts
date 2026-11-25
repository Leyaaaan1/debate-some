
import type { Purchase } from "../schemas.js";
import { simulateCoverage } from "./risk.engine.js";
// ---------- Numbers you can tune ----------
export const LIMITS = {
    paydayDangerDays: 5, // "petsa de peligro" = this many days before a payday
    thinMarginPct: 0.1, // money left after the installment is under 10% of income
    saveFirstMaxMonths: 6, // saving for longer than this is not a realistic plan
    coverageWaitBelow: 0.9, // covered in fewer than 9 of 10 imagined months = WAIT
    coverageDontBuyBelow: 0.7, // covered in fewer than 7 of 10 = DONT_BUY
} as const;

export type Verdict = "BUY" | "WAIT" | "DONT_BUY";
export type Confidence = "low" | "medium" | "high";
export type Reason = { code: string; text: string };

export type PayTiming =
    | { known: false }
    | {
    known: true;
    daysSincePayday: number;
    daysToNextPayday: number;
    onPayday: boolean;
    inDangerWindow: boolean;
};

export type Analysis = {
    isInstallment: boolean;
    totalCost: number; // what the user really pays (hulog x months, or the cash price)
    extraPaid: number; // installment total minus the listed price
    extraPct: number | null;

    emergencyFund: number | null; // never more than the savings
    spendable: number | null; // savings the user can use without touching it
    emergencyMonths: number | null; // how many months of bills it covers

    shareOfIncomePct: number | null;
    monthlyLeft: number | null; // income minus bills
    monthlyLeftAfter: number | null; // ...and minus the installment
    needsBothPaydays: boolean;

    cashLeft: number | null; // cash only: savings after paying (negative = not enough)
    emergencyDip: number | null; // cash only: how much of the emergency fund would be used
    monthsToSave: number | null; // cash only: months of saving still needed

    timing: PayTiming;
    coverage: number | null; // share of imagined months where bills + installment are covered

    missing: string[]; // facts we do not know
    confidenceLimit: Confidence; // the highest confidence the Judge may report
    verdictLimit: Verdict; // the most lenient verdict the numbers allow (for a non-essential)
    reasons: Reason[]; // why, strictest reasons first
};

export const peso = (n: number) =>
    (n < 0 ? "-" : "") + "₱" + Math.abs(Math.round(n)).toLocaleString("en-US");

// Days from one day of the month to another. Day 31 counts as 30, and months are treated as 30 days.
const gapDays = (from: number, to: number) =>
    ((Math.min(to, 30) - Math.min(from, 30)) % 30 + 30) % 30;

function payTiming(p: Purchase): PayTiming {
    const due = p.installmentDueDay;
    const payDays = p.payDays ?? [];
    const canCompare =
        due != null &&
        (p.payFrequency === "monthly" || p.payFrequency === "semi_monthly") &&
        payDays.length > 0;
    if (!canCompare) return { known: false };

    const since = Math.min(...payDays.map((d) => gapDays(d, due)));
    const until = Math.min(...payDays.map((d) => gapDays(due, d)));
    return {
        known: true,
        daysSincePayday: since,
        daysToNextPayday: until,
        onPayday: since === 0,
        inDangerWindow: since !== 0 && until >= 1 && until <= LIMITS.paydayDangerDays,
    };
}

export function analyze(p: Purchase): Analysis {
    const isInstallment = p.payment === "installment" && !!p.monthly && !!p.months;
    const totalCost = isInstallment ? p.monthly! * p.months! : p.price;
    const extraPaid = isInstallment ? totalCost - p.price : 0;
    const extraPct = isInstallment && p.price > 0 ? Math.round((extraPaid / p.price) * 100) : null;

    // ---------- Emergency fund ----------
    const emergencyFund =
        p.emergencyFund != null
            ? p.savings != null
                ? Math.min(p.emergencyFund, p.savings)
                : p.emergencyFund
            : null;
    const spendable =
        p.savings != null
            ? emergencyFund != null
                ? Math.max(p.savings - emergencyFund, 0)
                : p.savings
            : null;
    const emergencyMonths =
        emergencyFund != null && p.expenses != null && p.expenses > 0
            ? emergencyFund / p.expenses
            : null;

    // ---------- Cash flow ----------
    const shareOfIncomePct =
        p.income != null && p.income > 0 ? Math.round((totalCost / p.income) * 100) : null;
    const monthlyLeft = p.income != null && p.expenses != null ? p.income - p.expenses : null;
    const monthlyLeftAfter =
        monthlyLeft != null && isInstallment ? monthlyLeft - p.monthly! : null;
    const needsBothPaydays =
        isInstallment &&
        p.payFrequency === "semi_monthly" &&
        p.income != null &&
        p.monthly! > p.income / 2;

    // ---------- Cash purchase ----------
    let cashLeft: number | null = null;
    let emergencyDip: number | null = null;
    let monthsToSave: number | null = null;
    if (!isInstallment) {
        if (p.savings != null) {
            cashLeft = p.savings - p.price;
            if (emergencyFund != null && spendable != null) {
                emergencyDip = Math.min(Math.max(p.price - spendable, 0), emergencyFund);
            }
        }
        const saved = spendable ?? p.savings ?? 0;
        if (monthlyLeft != null && monthlyLeft > 0 && p.price > saved) {
            monthsToSave = Math.ceil((p.price - saved) / monthlyLeft);
        }
    }

    const timing = payTiming(p);
    const coverage = isInstallment ? simulateCoverage(p) : null;

    // ---------- What we do not know ----------
    const missing: string[] = [];
    if (p.income == null) missing.push("income");
    if (p.expenses == null) missing.push("monthly bills");
    if (p.savings == null) missing.push("savings");
    if (p.emergencyFund == null) missing.push("emergency fund");
    if (p.payFrequency == null) missing.push("pay schedule");
    if (isInstallment && p.installmentDueDay == null) missing.push("installment due day");

    let confidenceLimit: Confidence =
        missing.length === 0 ? "high" : missing.length === 1 ? "medium" : "low";
    // Irregular income is only an estimate, so never "high".
    if (p.payFrequency === "irregular" && confidenceLimit === "high") confidenceLimit = "medium";

    // ---------- Verdict limit (same order as the Judge's rules) ----------
    const hard: Reason[] = []; // each of these means DONT_BUY
    const caution: Reason[] = []; // each of these means WAIT

    if (isInstallment) {
        if (monthlyLeftAfter != null && monthlyLeftAfter < 0) {
            hard.push({
                code: "installment_does_not_fit",
                text: `Bills plus this installment are ${peso(-monthlyLeftAfter)} more than the monthly income`,
            });
        } else if (
            monthlyLeftAfter != null &&
            p.income != null &&
            p.income > 0 &&
            monthlyLeftAfter < p.income * LIMITS.thinMarginPct
        ) {
            caution.push({
                code: "thin_margin",
                text: `Only ${peso(monthlyLeftAfter)} would be left each month after bills and this installment`,
            });
        }
        if (timing.known && timing.inDangerWindow) {
            caution.push({
                code: "petsa_de_peligro",
                text: `The due date is ${timing.daysToNextPayday} day${timing.daysToNextPayday === 1 ? "" : "s"} before payday (petsa de peligro)`,
            });
        }
        if (p.payFrequency === "irregular") {
            caution.push({
                code: "irregular_income",
                text: "Income is irregular, so the monthly payment is not a sure thing",
            });
        }
        if (coverage != null) {
            const outOf10 = Math.round(coverage * 10);
            const text = `Bills plus this installment would be covered in only about ${outOf10} out of 10 imagined months`;
            if (coverage < LIMITS.coverageDontBuyBelow) hard.push({ code: "income_swings_hard", text });
            else if (coverage < LIMITS.coverageWaitBelow) caution.push({ code: "income_swings", text });
        }
    } else if (p.savings != null) {
        if (cashLeft != null && cashLeft < 0) {
            // Savings do not even cover the price.
            if (monthlyLeft == null) {
                caution.push({
                    code: "save_first_unknown",
                    text: "Savings do not cover the price, and the money left each month is unknown, so the time to save cannot be estimated",
                });
            } else if (monthsToSave == null) {
                hard.push({
                    code: "no_way_to_save",
                    text: "Savings do not cover the price and nothing is left each month after bills to save more",
                });
            } else if (monthsToSave > LIMITS.saveFirstMaxMonths) {
                hard.push({
                    code: "save_too_long",
                    text: `Savings do not cover the price and saving the rest would take about ${monthsToSave} months`,
                });
            } else {
                caution.push({
                    code: "save_first",
                    text: `Savings do not cover the price; about ${monthsToSave} month${monthsToSave === 1 ? "" : "s"} of saving would cover it`,
                });
            }
        } else if (emergencyDip != null && emergencyDip > 0) {
            hard.push({
                code: "emergency_fund_touched",
                text: `Paying cash would use ${peso(emergencyDip)} of the emergency fund`,
            });
        }
    }

    if (missing.length >= 2) {
        caution.push({
            code: "thin_data",
            text: `Too much is unknown to judge safely (missing: ${missing.join(", ")})`,
        });
    }

    const verdictLimit: Verdict = hard.length ? "DONT_BUY" : caution.length ? "WAIT" : "BUY";

    return {
        isInstallment,
        totalCost,
        extraPaid,
        extraPct,
        emergencyFund,
        spendable,
        emergencyMonths,
        shareOfIncomePct,
        monthlyLeft,
        monthlyLeftAfter,
        needsBothPaydays,
        cashLeft,
        emergencyDip,
        monthsToSave,
        timing,
        missing,
        confidenceLimit,
        verdictLimit,
        coverage,
        reasons: [...hard, ...caution],
    };
}