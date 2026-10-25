import { Pressable, StyleSheet, View } from "react-native";
import { AppText, Button, Card, TextField } from "../../components";
import { colors, layout, radius, spacing } from "../../theme";
import type { DraftItem } from "./items";

const CATEGORIES = ["Electronics", "Clothing", "Groceries", "Home", "Beauty", "Other"];

type Props = {
  item: DraftItem;
  index: number;
  onChange: (item: DraftItem) => void;
  onRemove: () => void;
};

export function ItemEditor({ item, index, onChange, onRemove }: Props) {
  return (
    <Card>
      <View style={styles.header}>
        <AppText variant="bodyStrong">Item {index + 1}</AppText>
        <Button label="Remove" variant="danger" size="small" onPress={onRemove} />
      </View>

      <TextField
        label="Product name"
        placeholder="e.g. Wireless earbuds"
        value={item.name}
        onChangeText={(name) => onChange({ ...item, name })}
      />

      <View style={styles.categoryBlock}>
        <TextField
          label="Category (optional)"
          placeholder="e.g. Electronics"
          value={item.category}
          onChangeText={(category) => onChange({ ...item, category })}
          autoCapitalize="words"
        />
        <View style={styles.chips}>
          {CATEGORIES.map((name) => {
            const selected = item.category.trim().toLowerCase() === name.toLowerCase();
            return (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`Category ${name}`}
                onPress={() => onChange({ ...item, category: name })}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <AppText variant="caption" color={selected ? "primary" : "textSecondary"}>
                  {name}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.row}>
        <TextField
          containerStyle={styles.flex}
          label="Price each (₱)"
          placeholder="0"
          value={item.price}
          onChangeText={(price) => onChange({ ...item, price })}
          keyboardType="decimal-pad"
          autoCapitalize="none"
        />
        <TextField
          containerStyle={styles.flex}
          label="Quantity"
          placeholder="1"
          value={item.quantity}
          onChangeText={(quantity) => onChange({ ...item, quantity })}
          keyboardType="number-pad"
          autoCapitalize="none"
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  categoryBlock: { gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: layout.borderWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { borderColor: colors.primary, backgroundColor: colors.primaryTint },
  row: { flexDirection: "row", gap: spacing.md },
  flex: { flex: 1 },
});
