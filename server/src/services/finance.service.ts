import type { Purchase } from "../schemas";

const peso = (n: number) =>
    (n < 0 ? "-" : "") + "₱" + Math.abs(Math.round(n)).toLocaleString("en-US");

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

    if (p.income != null && p.income > 0) {
        lines.push(
            `Total cost as a share of one month's income: ${Math.round((totalCost / p.income) * 100)}%`
        );
    }

    if (p.income != null && p.expenses != null) {
        const left = p.income - p.expenses;
        lines.push(`Money left each month after bills (before this purchase): ${peso(left)}`);
        if (isInstallment) {
            lines.push(
                `Money left each month after bills AND this installment: ${peso(left - p.monthly!)}`
            );
        } else if (left > 0 && p.price > (p.savings ?? 0)) {
            const months = Math.ceil((p.price - (p.savings ?? 0)) / left);
            lines.push(`Months needed to save the full price (counting current savings): ${months}`);
        }
    }

    if (!isInstallment && p.savings != null) {
        lines.push(
            `Savings left after paying cash: ${peso(p.savings - p.price)} (negative means savings do not cover it)`
        );
    }

    return lines.join("\n");
}