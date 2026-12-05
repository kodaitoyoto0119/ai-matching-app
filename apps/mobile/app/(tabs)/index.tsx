import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { api } from "@/lib/api";
import type { Proposal } from "@/lib/types";
import { colors, genderLabel } from "@/constants/theme";

export default function TodayScreen() {
  const router = useRouter();
  const [items, setItems] = useState<Proposal[]>([]);
  const [date, setDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const res = await api.today();
      setItems(res.items);
      setDate(res.date);
    } catch (e) {
      setError(e instanceof Error ? e.message : "読み込みに失敗しました");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function onInterest(p: Proposal) {
    setBusyId(p.id);
    try {
      const { meeting } = await api.interest(p.id);
      router.push({
        pathname: "/meeting",
        params: { payload: JSON.stringify(meeting) },
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "送信に失敗しました");
    } finally {
      setBusyId(null);
    }
  }

  async function onDecline(p: Proposal) {
    setBusyId(p.id);
    try {
      const res = await api.declineProposal(p.id);
      setError(res.message);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "送信に失敗しました");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>{date || "本日"} · AIからの提案</Text>
      <Text style={styles.title}>今日会ってみてはどうか、という3人です。</Text>
      <Text style={styles.lead}>
        理由は短く添えています。会うかどうかは、あなたが決めてください。
      </Text>
      {error ? <Text style={styles.notice}>{error}</Text> : null}
      {items.length === 0 && !error ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
      ) : null}
      {items.map((p) => (
        <View key={p.id} style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{p.candidate.displayName.slice(0, 1)}</Text>
          </View>
          <Text style={styles.name}>
            {p.candidate.displayName} · {p.candidate.age}歳 · {p.candidate.area}
          </Text>
          <Text style={styles.meta}>
            {genderLabel[p.candidate.gender]} · {p.candidate.profile.occupation}
          </Text>
          {p.reasons.map((r) => (
            <Text key={r.label} style={styles.reason}>
              {r.label} — {r.detail}
            </Text>
          ))}
          {p.candidate.profile.selfIntro ? (
            <Text style={styles.intro}>{p.candidate.profile.selfIntro}</Text>
          ) : null}
          <View style={styles.row}>
            <Pressable
              style={[styles.btn, styles.primary]}
              disabled={busyId === p.id || p.status === "interested"}
              onPress={() => void onInterest(p)}
            >
              <Text style={styles.primaryText}>
                {p.status === "interested" ? "調整中" : "会ってみたい"}
              </Text>
            </Pressable>
            <Pressable
              style={styles.btn}
              disabled={busyId === p.id}
              onPress={() => void onDecline(p)}
            >
              <Text style={styles.btnText}>今回は見送り</Text>
            </Pressable>
          </View>
          <View style={styles.row}>
            <Pressable
              onPress={() =>
                void api.block(p.candidate.id).then(load).catch((e) => setError(String(e)))
              }
            >
              <Text style={styles.link}>ブロック</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                void api
                  .report(p.candidate.id, "アプリから通報")
                  .then(() => setError("通報を記録しました（ローカルMVP）"))
                  .catch((e) => setError(String(e)))
              }
            >
              <Text style={styles.link}>通報</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 48, gap: 12 },
  kicker: { color: colors.accent, fontWeight: "600", fontSize: 13 },
  title: { fontSize: 22, fontWeight: "700", color: colors.ink, lineHeight: 30 },
  lead: { color: colors.muted, lineHeight: 22 },
  notice: { color: colors.good, lineHeight: 22 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 8,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 20, color: colors.accent, fontWeight: "700" },
  name: { fontSize: 18, fontWeight: "700", color: colors.ink },
  meta: { color: colors.muted },
  reason: { color: colors.ink, lineHeight: 20 },
  intro: { color: colors.muted, lineHeight: 20 },
  row: { flexDirection: "row", gap: 10, marginTop: 6, flexWrap: "wrap" },
  btn: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  primary: { backgroundColor: colors.accent, borderColor: colors.accent },
  primaryText: { color: "#fff", fontWeight: "700" },
  btnText: { color: colors.ink, fontWeight: "600" },
  link: { color: colors.danger, fontSize: 13 },
});
