import { useCallback, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { api } from "@/lib/api";
import type { Meeting } from "@/lib/types";
import { colors } from "@/constants/theme";

export default function MeetingsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<Meeting[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.meetings();
      setItems(res.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "読み込みに失敗しました");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>約束の候補</Text>
      <Text style={styles.lead}>
        日時とお店はAIの提案です。あなたが確定するまで約束にはなりません。予約は取りません。
      </Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {items.length === 0 ? <Text style={styles.lead}>まだ約束案はありません。</Text> : null}
      {items.map((m) => (
        <View key={m.id} style={styles.card}>
          <Text style={styles.name}>
            {m.counterpart?.displayName ?? "相手"} · {statusLabel(m.status)}
          </Text>
          <Text style={styles.meta}>
            {m.venue.area} / {m.venue.name}
          </Text>
          <Pressable onPress={() => void Linking.openURL(m.venue.url)}>
            <Text style={styles.link}>お店のページ（検索リンク）</Text>
          </Pressable>
          {m.selectedSlot ? (
            <Text style={styles.meta}>確定: {m.selectedSlot.label}</Text>
          ) : (
            m.slots.map((s) => (
              <Text key={s.startsAt} style={styles.meta}>
                候補 {s.label}
              </Text>
            ))
          )}
          {m.status === "pending_approval" ? (
            <Pressable
              style={styles.primary}
              onPress={() =>
                router.push({
                  pathname: "/meeting",
                  params: { payload: JSON.stringify(m) },
                })
              }
            >
              <Text style={styles.primaryText}>内容を確認して確定する</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

function statusLabel(status: string) {
  if (status === "pending_approval") return "あなたの承認待ち";
  if (status === "approved") return "確定";
  if (status === "declined") return "見送り";
  return status;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: "700", color: colors.ink },
  lead: { color: colors.muted, lineHeight: 22 },
  error: { color: colors.danger },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 6,
  },
  name: { fontWeight: "700", fontSize: 16, color: colors.ink },
  meta: { color: colors.muted },
  link: { color: colors.accent, fontWeight: "600" },
  primary: {
    marginTop: 8,
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
  },
  primaryText: { color: "#fff", fontWeight: "700" },
});
