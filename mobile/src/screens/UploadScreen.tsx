// SAVE AS: src/screens/UploadScreen.tsx   (REPLACES the old file)
// Logic is identical (pick, extract, edit, validate, continue). Only the layout/JSX changed:
//   - <Screen> -> <VintageScreen>, tappable dashed dropzone, framed screenshot, "shopping slip" preview.
// REQUIRES the new files: src/theme/vintage.ts, src/components/vintage/*, src/screens/upload/SlipPreview.tsx
import { useState, useRef } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { AppText, Button, Notice } from "@/components";

import { errorMessage } from "@/services/api";
import { extractFromImage } from "@/services/extractService";
import { pickScreenshot, type PickedImage } from "@/services/imagePicker";
import { colors, paper, radius, spacing, textStyles, vintageFonts } from "@/theme";
import { ItemEditor } from "./upload/ItemEditor";
import {
  emptyItem,
  toDraftItem,
  toReviewedItems,
  type DraftItem,
  type ReviewedItem,
} from "./upload/items";
import { SlipPreview } from "./upload/SlipPreview";
import {VintageScreen} from "@/components/vintage/VintageScreen";
import {PaperPanel, Plaque, Stamp} from "@/components/vintage/Ornaments";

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
  const runId = useRef(0);

  const runExtraction = async (picked: PickedImage) => {
    const id = ++runId.current;
    setStatus("extracting");
    setMessage(null);
    setFormError(null);
    try {
      const result = await extractFromImage({
        imageBase64: picked.base64,
        mimeType: picked.mimeType,
      });
      if (id !== runId.current) return; // cancelled while waiting
      setItems(result.items.map(toDraftItem));
      setWarnings(result.warnings);
      setStatus("done");
    } catch (err) {
      if (id !== runId.current) return; // cancelled, ignore the error
      setMessage(errorMessage(err));
      setStatus("error");
    }
  };

  const cancelExtraction = () => {
    runId.current++; // the running request's result will be ignored
    setImage(null);
    setStatus("idle");
    setMessage(null);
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
      <VintageScreen
          kicker="Listahan ng Bibilhin"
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
                    label="Sulit ba ‘to?"
                    onPress={handleContinue}
                    disabled={busy || items.length === 0}
                    style={styles.next}
                />
              </View>
            </>
          }
      >
        <PaperPanel ornate>
          <View style={styles.dropStack}>
            {image ? (
                <Image
                    source={{ uri: image.uri }}
                    style={styles.preview}
                    resizeMode="contain"
                    accessibilityLabel="The screenshot you chose"
                />
            ) : (
                <Pressable
                    onPress={handlePick}
                    disabled={busy}
                    accessibilityRole="button"
                    accessibilityLabel="Choose a screenshot"
                    style={({ pressed }) => [styles.dropzone, pressed && styles.dropzonePressed]}
                >
                  <Text style={styles.dropTitle}>Tap to choose a screenshot</Text>
                  <Text style={styles.dropHint}>Pili ng larawan</Text>
                  <View style={styles.stamps}>
                    <Stamp label="Shopee" />
                    <Stamp label="Lazada" />
                    <Stamp label="TikTok Shop" />
                  </View>
                </Pressable>
            )}
            {image ? (
                <Button label="Choose another screenshot" variant="secondary" onPress={handlePick} disabled={busy} />
            ) : null}
          </View>
        </PaperPanel>

        {busy ? (
            <View style={styles.busy}>
              <ActivityIndicator color={colors.primary} />
              <AppText variant="body" color="textSecondary">
                Reading your screenshot…
              </AppText>
              <Button label="Cancel" variant="secondary" onPress={cancelExtraction} />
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
          <Plaque title="Product details" caption="Detalye ng Produkto" />
          <AppText variant="label" color="textSecondary">
            {items.length > 0
                ? "These come from your screenshot. Edit anything that is wrong."
                : "Choose a screenshot above, or add an item yourself."}
          </AppText>
          {items.map((item, index) => (
              <PaperPanel key={item.key} tone="deep" padding={spacing.sm}>
                <ItemEditor
                    item={item}
                    index={index}
                    onChange={updateItem}
                    onRemove={() => removeItem(item.key)}
                />
              </PaperPanel>
          ))}
          <Button label="Add item manually" variant="secondary" onPress={addItem} disabled={busy} />
        </View>

        <SlipPreview items={items} />
      </VintageScreen>
  );
}

const styles = StyleSheet.create({
  dropStack: { gap: spacing.md },
  dropzone: {
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.accent,
    borderRadius: radius.md,
    backgroundColor: paper.deep,
  },
  dropzonePressed: { backgroundColor: paper.edge },
  dropGlyph: { fontSize: 32, lineHeight: 38, color: colors.primary },
  dropTitle: { ...textStyles.subheading, fontFamily: vintageFonts.serif, color: colors.primary, textAlign: "center" },
  dropHint: { ...textStyles.label, fontFamily: vintageFonts.serif, fontStyle: "italic", color: colors.textSecondary },
  stamps: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: spacing.sm, marginTop: spacing.md },
  preview: {
    width: "100%",
    height: 240,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: paper.edge,
    backgroundColor: paper.deep,
  },
  busy: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  list: { gap: spacing.md },
  footerRow: { flexDirection: "row", gap: spacing.md },
  back: { flex: 1 },
  next: { flex: 2 },
});