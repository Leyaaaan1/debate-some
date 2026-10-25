export type Agent = "advocate" | "skeptic";
export type VerdictCode = "BUY" | "WAIT" | "DONT_BUY";

export type DebateMessage = {
  id: string;
  agent: Agent;
  stage: "opening" | "rebuttal" | "reply";
  text: string;
};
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
