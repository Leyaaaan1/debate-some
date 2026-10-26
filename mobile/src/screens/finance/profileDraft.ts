import type { Profile } from "@/db/profileRepo";
import type { PayFrequency } from "@/types";

export type ProfileDraft = {
    emergencyFund: string;
    payFrequency: PayFrequency | null;
    payDay1: string;
    payDay2: string;
};

// 15 and 30 are the usual paydays for employees in the Philippines.
export const emptyProfileDraft = (): ProfileDraft => ({
    emergencyFund: "",
    payFrequency: null,
    payDay1: "15",
    payDay2: "30",
});

export function toProfileDraft(p: Profile): ProfileDraft {
    return {
        emergencyFund: p.emergencyFund === null ? "" : String(p.emergencyFund),
        payFrequency: p.payFrequency,
        payDay1: p.payDays[0] ? String(p.payDays[0]) : "15",
        payDay2: p.payDays[1] ? String(p.payDays[1]) : "30",
    };
}

type Result = { ok: true; value: Profile } | { ok: false; error: string };

const parseDay = (text: string): number | null => {
    const n = Number(text.trim());
    return Number.isInteger(n) && n >= 1 && n <= 31 ? n : null;
};

export function fromProfileDraft(d: ProfileDraft): Result {
    let emergencyFund: number | null = null;
    const fundText = d.emergencyFund.trim().replace(/,/g, "");
    if (fundText !== "") {
        const n = Number(fundText);
        if (!Number.isFinite(n) || n < 0) {
            return { ok: false, error: "Emergency fund must be a number, like 20000." };
        }
        emergencyFund = n;
    }

    let payDays: number[] = [];
    if (d.payFrequency === "semi_monthly") {
        const a = parseDay(d.payDay1);
        const b = parseDay(d.payDay2);
        if (a === null || b === null || a === b) {
            return { ok: false, error: "Enter two different paydays from 1 to 31, like 15 and 30." };
        }
        payDays = [a, b].sort((x, y) => x - y);
    } else if (d.payFrequency === "monthly") {
        const a = parseDay(d.payDay1);
        if (a === null) return { ok: false, error: "Enter your payday as a day from 1 to 31." };
        payDays = [a];
    }

    return { ok: true, value: { emergencyFund, payFrequency: d.payFrequency, payDays } };
}