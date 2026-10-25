import { StyleSheet, View, type KeyboardTypeOptions } from "react-native";
import { AppText, Button, Card, TextField } from "../../components";
import { spacing } from "../../theme";
import { emptyRow, type DraftRow } from "./drafts";
import type { FieldDef, SectionDef } from "./sections";

type Props = {
  def: SectionDef;
  rows: DraftRow[];
  onChange: (rows: DraftRow[]) => void;
};

const keyboardFor = (kind: FieldDef["kind"]): KeyboardTypeOptions =>
  kind === "money" ? "decimal-pad" : kind === "integer" ? "number-pad" : "default";

export function RecordSection({ def, rows, onChange }: Props) {
  const setValue = (rowKey: string, field: string, value: string) =>
    onChange(
      rows.map((r) => (r.key === rowKey ? { ...r, values: { ...r.values, [field]: value } } : r))
    );
  const remove = (rowKey: string) => onChange(rows.filter((r) => r.key !== rowKey));
  const add = () => onChange([...rows, emptyRow()]);

  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <AppText variant="subheading">{def.title}</AppText>
        <AppText variant="label" color="textSecondary">
          {def.hint}
        </AppText>
      </View>

      {rows.map((r, index) => (
        <Card key={r.key}>
          <View style={styles.rowHeader}>
            <AppText variant="bodyStrong">
              {def.itemName} {index + 1}
            </AppText>
            <Button label="Remove" variant="danger" size="small" onPress={() => remove(r.key)} />
          </View>
          {def.fields.map((f) => (
            <TextField
              key={f.key}
              label={f.required ? f.label : `${f.label} (optional)`}
              placeholder={f.placeholder}
              value={r.values[f.key] ?? ""}
              onChangeText={(text) => setValue(r.key, f.key, text)}
              keyboardType={keyboardFor(f.kind)}
              autoCapitalize={f.kind === "text" ? "words" : "none"}
            />
          ))}
        </Card>
      ))}

      <Button label={`Add ${def.itemName.toLowerCase()}`} variant="secondary" onPress={add} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  heading: { gap: spacing.xs },
  rowHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
