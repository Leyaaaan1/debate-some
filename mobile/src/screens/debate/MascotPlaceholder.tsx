import type { ReactNode } from "react";
import { View } from "react-native";
import { AppText } from "@/components";
import { mascotStyles as s } from "./styles";

export type MascotMood = "idle" | "thinking" | "talking" | "done";

type Props = {
    mood?: MascotMood;
    children?: ReactNode;
};

export function MascotPlaceholder({ mood = "idle", children }: Props) {
    const active = mood === "thinking" || mood === "talking";

    return (
        <View style={s.wrap}>
            <View
                style={[s.stage, active && s.stageActive]}
                accessible
                accessibilityLabel={`Mascot, ${mood}`}
            >
                {children ?? (
                    <AppText variant="caption" color="textMuted">
                        Mascot
                    </AppText>
                )}
            </View>
        </View>
    );
}