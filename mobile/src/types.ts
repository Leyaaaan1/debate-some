export type Purchase = {
    item: string;
    price: number;
    purpose: string;
    payment: "cash" | "installment";
    monthly: number | null;
    months: number | null;
    income: number | null;
    savings: number | null;
    expenses: number | null;
};

export type DebateMessage = {
    id: string;
    agent: "advocate" | "skeptic";
    stage: "opening" | "rebuttal";
    text: string;
};

export type VerdictCode = "BUY" | "WAIT" | "DONT_BUY";

export type Verdict = {
    verdict: VerdictCode;
    confidence: "low" | "medium" | "high";
    summary: string;
    reasonsFor: string[];
    reasonsAgainst: string[];
    missingInfo: string[];
    wouldChangeIf: string;
};

export type DebateResult = { messages: DebateMessage[]; verdict: Verdict };