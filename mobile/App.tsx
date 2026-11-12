// Save as App.tsx (replaces the old one)
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, BackHandler, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SQLiteProvider, useSQLiteContext } from "expo-sqlite";
import { loadFinanceSnapshot } from "@/services/financeSnapshot";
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

// Decides where a user starts: no saved income yet = new user = finance form first.
function FirstRunCheck({ onDone }: { onDone: (isNew: boolean) => void }) {
    const db = useSQLiteContext();
    useEffect(() => {
        let alive = true;
        loadFinanceSnapshot(db)
            .then((snap) => Number((snap as unknown as Record<string, unknown>).income) > 0)
            .catch(() => true) // if it can't be read, don't trap the user on the form
            .then((hasIncome) => {
                if (alive) onDone(!hasIncome);
            });
        return () => {
            alive = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [db]);
    return <Loading />;
}

export default function App() {
  const [route, setRoute] = useState<Route>("upload");
    const [reviewedItems, setReviewedItems] = useState<ReviewedItem[]>([]);
    const [debateKey, setDebateKey] = useState(0);
    const [debateDone, setDebateDone] = useState(false);
  // Android back button returns to the home screen instead of closing the app.
    const [checked, setChecked] = useState(false);
    const goHome = () => {
        if (debateDone) {
            setReviewedItems([]);
            setDebateDone(false);
        }
        setRoute("upload");
    };

    useEffect(() => {
        if (route === "upload") return;
        const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
            goHome();
            return true;
        });
        return () => subscription.remove();
    }, [route, debateDone]);
    ;

    const handleItemsReviewed = (items: ReviewedItem[]) => {
        // Keep the chat only if it is unfinished and the items are the same.
        const changed = JSON.stringify(items) !== JSON.stringify(reviewedItems);
        console.log("items reviewed", { changed, debateDone, debateKey });
        if (changed || debateDone) {
            // Phase 1: remove the old debate completely.
            setReviewedItems([]);
            setDebateDone(false);
            // Phase 2: mount a new one with the new items.
            setTimeout(() => {
                setDebateKey((k) => k + 1);
                setReviewedItems(items);
                setRoute("debate");
            }, 50);
            return;
        }
        setRoute("debate");
    };

    if (!checked) {
        return (
            <SafeAreaProvider>
                <StatusBar style="dark" />
                <WithDb>
                    <FirstRunCheck
                        onDone={(isNew) => {
                            if (isNew) setRoute("profile"); // new user starts on the finance form
                            setChecked(true);
                        }}
                    />
                </WithDb>
            </SafeAreaProvider>
        );
    }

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
                          key={`${debateKey}:${reviewedItems.map((i) => i.name).join("|")}`}
                          items={reviewedItems}
                          onBack={goHome}
                          onDone={() => setDebateDone(true)}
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