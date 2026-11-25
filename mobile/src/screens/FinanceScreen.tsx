// SAVE AS: src/screens/FinanceScreen.tsx   (REPLACES the old file)
// Logic is identical (load, preview, validate, save). Only the layout/JSX changed:
//   - <Screen> -> <VintageScreen>, sections framed in antique panels, summary moved to the top.
// REQUIRES the new files: src/theme/vintage.ts, src/components/vintage/*
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { AppText, Button, Notice, TextField } from "@/components";
import { loadFinance, saveFinance } from "@/db/financeRepo";
import { loadProfile, saveProfile } from "@/db/profileRepo";
import { colors, spacing } from "@/theme";
import {
  emptyDraft,
  fromDraftState,
  previewSummary,
  toDraftState,
  type DraftRow,
  type DraftState,
} from "./finance/drafts";
import { PayScheduleSection } from "./finance/PayScheduleSection";
import {
  emptyProfileDraft,
  fromProfileDraft,
  toProfileDraft,
  type ProfileDraft,
} from "./finance/profileDraft";
import { RecordSection } from "./finance/RecordSection";
import { SECTIONS, type SectionId } from "./finance/sections";
import { SummaryCard } from "./finance/SummaryCard";
import {VintageScreen} from "@/components/vintage/VintageScreen";
import {PaperPanel, Plaque} from "@/components/vintage/Ornaments";

type Props = { onSaved: () => void };

export function FinanceScreen({ onSaved }: Props) {
  const db = useSQLiteContext();
  const [draft, setDraft] = useState<DraftState | null>(null);
  const [profile, setProfile] = useState<ProfileDraft>(emptyProfileDraft());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Load what was saved before, so coming back to this screen shows it.
  useEffect(() => {
    let active = true;
    Promise.all([loadFinance(db), loadProfile(db)])
        .then(([data, saved]) => {
          if (!active) return;
          setDraft(toDraftState(data));
          setProfile(toProfileDraft(saved));
        })
        .catch(() => {
          if (!active) return;
          setDraft(emptyDraft());
          setError("Couldn't load your saved details.");
        });
    return () => {
      active = false;
    };
  }, [db]);

  const summary = useMemo(() => (draft ? previewSummary(draft) : null), [draft]);

  const setRows = (id: SectionId, rows: DraftRow[]) =>
      setDraft((d) => (d ? { ...d, rows: { ...d.rows, [id]: rows } } : d));

  const handleSave = async () => {
    if (!draft) return;

    const parsed = fromDraftState(draft);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    const parsedProfile = fromProfileDraft(profile);
    if (!parsedProfile.ok) {
      setError(parsedProfile.error);
      return;
    }
    const { incomeLow, incomeHigh } = parsedProfile.value;
    if (incomeLow !== null && incomeHigh !== null) {
      const usual = summary?.monthlyIncome ?? 0;
      if (incomeLow > usual || usual > incomeHigh) {
        setError("Your usual monthly income must be between your worst and best month.");
        return;
      }
    }

    setError(null);
    setSaving(true);
    try {
      await saveFinance(db, parsed.value);
      await saveProfile(db, parsedProfile.value);
      onSaved();
    } catch {
      setError("Couldn't save your details. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
      <VintageScreen
          kicker="Talaan ng Pera"
          title="Your finances"
          subtitle="Tell us about your monthly money so the advice fits your real situation."
          footer={
            <>
              {error ? <Notice tone="error">{error}</Notice> : null}
              <Button label="Save" onPress={handleSave} loading={saving} disabled={!draft} />
            </>
          }
      >
        {!draft || !summary ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.primary} />
            </View>
        ) : (
            <>
              <Plaque title="Budget overview" caption="Buod" />
              <PaperPanel ornate padding={spacing.sm}>
                <SummaryCard summary={summary} />
              </PaperPanel>

              <Plaque title="Money in & out" caption="Kita at Gastos" />
              {SECTIONS.map((def) => (
                  <PaperPanel key={def.id} tone="deep" padding={spacing.sm}>
                    <RecordSection def={def} rows={draft.rows[def.id]} onChange={(rows) => setRows(def.id, rows)} />
                  </PaperPanel>
              ))}

              <Plaque title="Savings" caption="Ipon" />
              <PaperPanel ornate>
                <View style={styles.stack}>
                  <TextField
                      label="Total savings (₱, optional)"
                      placeholder="0"
                      value={draft.savings}
                      onChangeText={(text) => setDraft((d) => (d ? { ...d, savings: text } : d))}
                      keyboardType="decimal-pad"
                      autoCapitalize="none"
                  />

                  <View style={styles.group}>
                    <TextField
                        label="Emergency fund (₱, optional)"
                        placeholder="0"
                        value={profile.emergencyFund}
                        onChangeText={(text) => setProfile((p) => ({ ...p, emergencyFund: text }))}
                        keyboardType="decimal-pad"
                        autoCapitalize="none"
                    />
                    <AppText variant="label" color="textSecondary">
                      The part of your savings you keep for emergencies. We will not count it as money you
                      can spend. Saving 3 to 6 months of your bills is a common goal.
                    </AppText>
                  </View>
                </View>
              </PaperPanel>

              <Plaque title="Pay schedule" caption="Sahod" />
              <PaperPanel tone="deep" padding={spacing.sm}>
                <PayScheduleSection value={profile} onChange={setProfile} />
              </PaperPanel>
            </>
        )}
      </VintageScreen>
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: spacing.xxl, alignItems: "center" },
  stack: { gap: spacing.lg },
  group: { gap: spacing.sm },
});