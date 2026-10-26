import { useState } from "react";
import { ActivityIndicator, Image, StyleSheet, View } from "react-native";
import { AppText, Button, Card, Notice, Screen } from "@/components";
import { errorMessage } from "@/services/api";
import { extractFromImage } from "@/services/extractService";
import { pickScreenshot, type PickedImage } from "@/services/imagePicker";
import { colors, radius, spacing } from "@/theme";
import { ItemEditor } from "./upload/ItemEditor";
import {
  emptyItem,
  toDraftItem,
  toReviewedItems,
  type DraftItem,
  type ReviewedItem,
} from "./upload/items";

type Status = "idle" | "extracting" | "done" | "error";

type Props = {
  onBack?: () => void;
  onContinue: (items: ReviewedItem[]) => void;
};

export function UploadScreen({ onBack, onContinue }: Props) {
  console.log("UploadScreen: render");
  const [image, setImage] = useState<PickedImage | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [items, setItems] = useState<DraftItem[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const busy = status === "extracting";

  const runExtraction = async (picked: PickedImage) => {
    setStatus("extracting");
    setMessage(null);
    setFormError(null);
    try {
      const result = await extractFromImage({
        imageBase64: picked.base64,
        mimeType: picked.mimeType,
      });
      setItems(result.items.map(toDraftItem));
      setWarnings(result.warnings);
      setStatus("done");
    } catch (err) {
      setMessage(errorMessage(err));
      setStatus("error");
    }
  };

  const handlePick = async () => {
    setMessage(null);
    try {
      const picked = await pickScreenshot();
      if (!picked) return;
      setImage(picked);
      await runExtraction(picked);
    } catch (err) {
      setMessage(errorMessage(err));
    }
  };

  const updateItem = (next: DraftItem) =>
    setItems((list) => list.map((i) => (i.key === next.key ? next : i)));
  const removeItem = (key: string) => setItems((list) => list.filter((i) => i.key !== key));
  const addItem = () => setItems((list) => [...list, emptyItem()]);

  const handleContinue = () => {
    const result = toReviewedItems(items);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setFormError(null);
    onContinue(result.items);
  };

  return (
    <Screen
      title="What do you want to buy?"
      subtitle="Upload a screenshot from Shopee, Lazada or TikTok Shop. Check the details and fix anything that looks wrong."
      footer={
        <>
          {formError ? <Notice tone="error">{formError}</Notice> : null}
          <View style={styles.footerRow}>
            {onBack ? (
                <Button label="Back" variant="secondary" onPress={onBack} style={styles.back} />
            ) : null}
            <Button
                label="Continue"
                onPress={handleContinue}
                disabled={busy || items.length === 0}
                style={styles.next}
            />
          </View>
        </>
      }
    >
      <Card>
        {image ? (
          <Image
            source={{ uri: image.uri }}
            style={styles.preview}
            resizeMode="contain"
            accessibilityLabel="The screenshot you chose"
          />
        ) : (
          <View style={styles.placeholder}>
            <AppText variant="body" color="textMuted">
              No screenshot yet
            </AppText>
          </View>
        )}
        <Button
          label={image ? "Choose another screenshot" : "Choose a screenshot"}
          variant="secondary"
          onPress={handlePick}
          disabled={busy}
        />
      </Card>

      {busy ? (
        <View style={styles.busy}>
          <ActivityIndicator color={colors.primary} />
          <AppText variant="body" color="textSecondary">
            Reading your screenshot…
          </AppText>
        </View>
      ) : null}

      {message ? <Notice tone="error">{message}</Notice> : null}
      {status === "error" && image ? (
        <Button label="Try again" variant="secondary" onPress={() => runExtraction(image)} />
      ) : null}

      {warnings.map((warning) => (
        <Notice key={warning} tone="warning">
          {warning}
        </Notice>
      ))}
      {status === "done" && items.length === 0 ? (
        <Notice tone="info">
          We couldn't find any products in that screenshot. You can add them below.
        </Notice>
      ) : null}

      <View style={styles.list}>
        <View style={styles.listHeading}>
          <AppText variant="subheading">Product details</AppText>
          <AppText variant="label" color="textSecondary">
            {items.length > 0
              ? "These come from your screenshot. Edit anything that is wrong."
              : "Choose a screenshot above, or add an item yourself."}
          </AppText>
        </View>
        {items.map((item, index) => (
          <ItemEditor
            key={item.key}
            item={item}
            index={index}
            onChange={updateItem}
            onRemove={() => removeItem(item.key)}
          />
        ))}
        <Button label="Add item manually" variant="secondary" onPress={addItem} disabled={busy} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { width: "100%", height: 240, borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
  placeholder: {
    height: 160,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  busy: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  list: { gap: spacing.md },
  listHeading: { gap: spacing.xs },
  footerRow: { flexDirection: "row", gap: spacing.md },
  back: { flex: 1 },
  next: { flex: 2 },
});
