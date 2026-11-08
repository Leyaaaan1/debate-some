// Save as App.tsx (replaces the old one)
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, BackHandler, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SQLiteProvider } from "expo-sqlite";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { TopBar } from "@/components/TopBar";
import { migrateDb } from "@/db/database";
import { DebateScreen } from "@/screens/DebateScreen";
import { FinanceScreen } from "@/screens/FinanceScreen";
import { UploadScreen } from "@/screens/UploadScreen";
import type { ReviewedItem } from "@/screens/upload/items";
import { colors } from "@/theme";

// "upload" is the home screen. "profile" is the finance form.
type Route = "upload" | "profile" | "debate";

function Loading() {
  return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
  );
}

// Only the screens that read or write the database need it.
function WithDb({ children }: { children: ReactNode }) {
  return (
      <Suspense fallback={<Loading />}>
        <SQLiteProvider databaseName="app.db" onInit={migrateDb} useSuspense>
          {children}
        </SQLiteProvider>
      </Suspense>
  );
}

export default function App() {
  const [route, setRoute] = useState<Route>("upload");
    const [reviewedItems, setReviewedItems] = useState<ReviewedItem[]>([]);
    const [debateKey, setDebateKey] = useState(0);
  // Android back button returns to the home screen instead of closing the app.
  useEffect(() => {
    if (route === "upload") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setRoute("upload");
      return true;
    });
    return () => subscription.remove();
  }, [route]);

    const handleItemsReviewed = (items: ReviewedItem[]) => {
        // Same items as before: keep the existing chat. Different items: start fresh.
        if (JSON.stringify(items) !== JSON.stringify(reviewedItems)) {
            setReviewedItems(items);
            setDebateKey((k) => k + 1);
        }
        setRoute("debate");
    };

  return (
      <SafeAreaProvider>
        <StatusBar style="dark" />

        {/* Home. Stays mounted (just hidden) so your screenshot and items are kept
          when you visit the profile or the debate and come back. */}
        <View style={route === "upload" ? styles.flex : styles.hidden}>
            <TopBar title="Tambag" onProfile={() => setRoute("profile")} />
          <UploadScreen onContinue={handleItemsReviewed} />
        </View>

        {route === "profile" ? (
            <View style={styles.flex}>
              <TopBar title="Profile" onBack={() => setRoute("upload")} />
              <WithDb>
                <FinanceScreen onSaved={() => setRoute("upload")} />
              </WithDb>
            </View>
        ) : null}

          {reviewedItems.length > 0 ? (
              <View style={route === "debate" ? styles.flex : styles.hidden}>
                  <WithDb>
                      <DebateScreen
                          key={debateKey}
                          items={reviewedItems}
                          onBack={() => setRoute("upload")}
                      />
                  </WithDb>
              </View>
          ) : null}
      </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  hidden: { display: "none" },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
});