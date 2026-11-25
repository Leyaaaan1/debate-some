// Save as src/db/profileRepo.ts
// Reads and writes the one-row `profile` table: emergency fund and pay schedule.
// Savings stay in financeRepo, so the two never overwrite each other.
import type { SQLiteDatabase } from "expo-sqlite";
import type { PayFrequency } from "@/types";
import { fromCentavos, toCentavos } from "./money";

export type Profile = {
    emergencyFund: number | null; // pesos
    payFrequency: PayFrequency | null;
    payDays: number[]; // days of the month, e.g. [15, 30]
    incomeLow: number | null; // pesos, worst month (irregular income only)
    incomeHigh: number | null; // pesos, best month
};

type ProfileRow = {
    emergency_fund_centavos: number | null;
    pay_frequency: string | null;
    pay_days: string | null;
    income_low_centavos: number | null;
    income_high_centavos: number | null;
};

const FREQUENCIES: PayFrequency[] = ["monthly", "semi_monthly", "weekly", "irregular"];
const isFrequency = (v: unknown): v is PayFrequency => FREQUENCIES.includes(v as PayFrequency);

export async function loadProfile(db: SQLiteDatabase): Promise<Profile> {
    const row = await db.getFirstAsync<ProfileRow>(
        "SELECT emergency_fund_centavos, pay_frequency, pay_days, income_low_centavos, income_high_centavos FROM profile WHERE id = 1"
    );

    const payDays = (row?.pay_days ?? "")
        .split(",")
        .map((s) => Number(s))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 31);

    return {
        emergencyFund:
            row?.emergency_fund_centavos == null ? null : fromCentavos(row.emergency_fund_centavos),
        payFrequency: isFrequency(row?.pay_frequency) ? row.pay_frequency : null,
        payDays,
        incomeLow: row?.income_low_centavos == null ? null : fromCentavos(row.income_low_centavos),
        incomeHigh: row?.income_high_centavos == null ? null : fromCentavos(row.income_high_centavos),
    };
}

export async function saveProfile(db: SQLiteDatabase, profile: Profile): Promise<void> {
    await db.runAsync(
        `INSERT INTO profile (id, emergency_fund_centavos, pay_frequency, pay_days, income_low_centavos, income_high_centavos)
     VALUES (1, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       emergency_fund_centavos = excluded.emergency_fund_centavos,
       pay_frequency = excluded.pay_frequency,
       pay_days = excluded.pay_days,
       income_low_centavos = excluded.income_low_centavos,
       income_high_centavos = excluded.income_high_centavos`,
        [
            profile.emergencyFund === null ? null : toCentavos(profile.emergencyFund),
            profile.payFrequency,
            profile.payDays.length ? profile.payDays.join(",") : null,
            profile.incomeLow === null ? null : toCentavos(profile.incomeLow),
            profile.incomeHigh === null ? null : toCentavos(profile.incomeHigh),
        ]
    );
}