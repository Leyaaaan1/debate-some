// Save as src/screens/debate/StatusStrip.tsx (replaces the old one)
// Tells the user what is happening: an adviser is typing, responding, or the chat is finished.
import { View } from "react-native";
import { AppText } from "@/components";
import { statusStyles as s } from "./styles";

export type ChatStatus = "typing" | "speaking" | "finished";

type Props = {
    status: ChatStatus | null;
    speaker?: string; // e.g. "Advocate"
};

export function StatusStrip({ status, speaker }: Props) {
    if (!status) return null;

    return (
        <View style={s.strip} accessibilityLiveRegion="polite">
            {status === "typing" ? (
                <AppText variant="label" color="textSecondary">
                    {speaker ? `${speaker} is typing…` : "Getting the advisers ready…"}
                </AppText>
            ) : null}

            {status === "speaking" ? (
                <AppText variant="label" color="textSecondary">
                    {speaker ? `${speaker} is responding…` : "Responding…"}
                </AppText>
            ) : null}

            {status === "finished" ? (
                <AppText variant="label" color="textSecondary">
                    ✓ Conversation finished
                </AppText>
            ) : null}
        </View>
    );
}