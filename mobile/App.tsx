import { Suspense, useEffect, useState } from "react";
import { ActivityIndicator, BackHandler, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SQLiteProvider } from "expo-sqlite";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { migrateDb } from "@/db/database";
import { DebateScreen } from "@/screens/DebateScreen";
import { FinanceScreen } from "@/screens/FinanceScreen";
import { UploadScreen } from "@/screens/UploadScreen";
import type { ReviewedItem } from "@/screens/upload/items";
import { colors } from "@/theme";

type Route = "finance" | "upload" | "debate";

function Loading() {
  return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
  );
}

export default function App() {
  const [route, setRoute] = useState<Route>("finance");
  const [reviewedItems, setReviewedItems] = useState<ReviewedItem[]>([]);

  // Android back button goes back one screen instead of closing the app.
  useEffect(() => {
    if (route === "finance") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setRoute(route === "debate" ? "upload" : "finance");
      return true;
    });
    return () => subscription.remove();
  }, [route]);

  const handleItemsReviewed = (items: ReviewedItem[]) => {
    setReviewedItems(items);
    setRoute("debate");
  };

  return (
      <SafeAreaProvider>
        <StatusBar style="dark" />
        {route === "finance" ? (
            <Suspense fallback={<Loading />}>
              <SQLiteProvider databaseName="app.db" onInit={migrateDb} useSuspense>
                <FinanceScreen onSaved={() => setRoute("upload")} />
              </SQLiteProvider>
            </Suspense>
        ) : route === "upload" ? (
            <UploadScreen onBack={() => setRoute("finance")} onContinue={handleItemsReviewed} />
        ) : (
            <Suspense fallback={<Loading />}>
              <SQLiteProvider databaseName="app.db" onInit={migrateDb} useSuspense>
                <DebateScreen items={reviewedItems} onBack={() => setRoute("upload")} />
              </SQLiteProvider>
            </Suspense>
        )}
      </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
});