import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { Button, Notice, Screen, TextField } from "@/components";
import { loadFinance, saveFinance } from "@/db/financeRepo";
import { colors, spacing } from "@/theme";
import {
  emptyDraft,
  fromDraftState,
  previewSummary,
  toDraftState,
  type DraftRow,
  type DraftState,
} from "./finance/drafts";
import { RecordSection } from "./finance/RecordSection";
import { SECTIONS, type SectionId } from "./finance/sections";
import { SummaryCard } from "./finance/SummaryCard";

type Props = { onSaved: () => void };

export function FinanceScreen({ onSaved }: Props) {
  const db = useSQLiteContext();
  const [draft, setDraft] = useState<DraftState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Load what was saved before, so coming back to this screen shows it.
  useEffect(() => {
    let active = true;
    loadFinance(db)
      .then((data) => {
        if (active) setDraft(toDraftState(data));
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
    setError(null);
    setSaving(true);
    console.log("save: start");
    try {
      await saveFinance(db, parsed.value);
      console.log("save: done, calling onSaved");
      onSaved();
    } catch (e) {
      console.log("save: FAILED", e);
      setError("Couldn't save your details. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    let active = true;
    console.log("load: start");
    loadFinance(db)
        .then((data) => {
          console.log("load: ok");
          if (active) setDraft(toDraftState(data));
        })
        .catch((e) => {
          console.log("load: FAILED", e);
          if (!active) return;
          setDraft(emptyDraft());
          setError("Couldn't load your saved details.");
        });
    return () => {
      active = false;
    };
  }, [db]);

  return (
    <Screen
      title="Your finances"
      subtitle="Tell us about your monthly money so the advice fits your real situation
      ."
      footer={
        <>
          {error ? <Notice tone="error">{error}</Notice> : null}
          <Button
            label="Save and continue"
            onPress={handleSave}
            loading={saving}
            disabled={!draft}
          />
        </>
      }
    >
      {!draft || !summary ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <>
          {SECTIONS.map((def) => (
            <RecordSection
              key={def.id}
              def={def}
              rows={draft.rows[def.id]}
              onChange={(rows) => setRows(def.id, rows)}
            />
          ))}

          <TextField
            label="Total savings (₱, optional)"
            placeholder="0"
            value={draft.savings}
            onChangeText={(text) => setDraft((d) => (d ? { ...d, savings: text } : d))}
            keyboardType="decimal-pad"
            autoCapitalize="none"
          />

          <SummaryCard summary={summary} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: spacing.xxl, alignItems: "center" },
});
