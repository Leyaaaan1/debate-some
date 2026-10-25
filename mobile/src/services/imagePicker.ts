import * as ImagePicker from "expo-image-picker";
import { MAX_IMAGE_BASE64 } from "../config/limits";
import type { ImageMimeType } from "./extractService";

export type PickedImage = { uri: string; base64: string; mimeType: ImageMimeType };

const ALLOWED: readonly string[] = ["image/jpeg", "image/png", "image/webp"];

function detectMimeType(asset: ImagePicker.ImagePickerAsset): ImageMimeType | null {
  const declared = asset.mimeType?.toLowerCase();
  if (declared && ALLOWED.includes(declared)) return declared as ImageMimeType;

  const extension = asset.uri.split("?")[0].split(".").pop()?.toLowerCase();
  if (extension === "png") return "image/png";
  if (extension === "webp") return "image/webp";
  if (extension === "jpg" || extension === "jpeg") return "image/jpeg";
  return null;
}

// Opens the photo library. Returns null if the user cancels; throws an Error
// with a message that is safe to show if the image cannot be used.
export async function pickScreenshot(): Promise<PickedImage | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    base64: true,
    quality: 0.6,
    allowsMultipleSelection: false,
  });
  if (result.canceled) return null;

  const asset = result.assets[0];
  if (!asset?.base64) throw new Error("Couldn't read that image. Please try another one.");

  const mimeType = detectMimeType(asset);
  if (!mimeType) throw new Error("Please choose a JPG, PNG or WebP image.");

  if (asset.base64.length > MAX_IMAGE_BASE64) {
    throw new Error("That image is too large. Try a smaller screenshot.");
  }
  return { uri: asset.uri, base64: asset.base64, mimeType };
}
