import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { api, setUserId } from "@/lib/api";
import type { Personality, User } from "@/lib/types";
import { colors, genderLabel } from "@/constants/theme";

const WEEK = ["日", "月", "火", "水", "木", "金", "土"];

export default function MeScreen() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [personalities, setPersonalities] = useState<Personality[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [{ user: me }, p] = await Promise.all([api.me(), api.personalities()]);
      setUser(me);
      setPersonalities(p.personalities);
    } catch (e) {
      setError(e instanceof Error ? e.message : "読み込みに失敗しました");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function pickPersonality(id: string) {
    const res = await api.patchMe({ personalityId: id });
    setUser(res.user);
  }

  async function toggleDay(day: number) {
    if (!user) return;
    const weekdays = user.availability.weekdays.includes(day)
      ? user.availability.weekdays.filter((d) => d !== day)
      : [...user.availability.weekdays, day].sort();
    const res = await api.patchMe({
      availability: { ...user.availability, weekdays },
    });
    setUser(res.user);
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>マイページ</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {user ? (
        <>
          <Text style={styles.name}>
            {user.displayName} · {user.age}歳 · {user.area}
          </Text>
          <Text style={styles.meta}>
            自分: {genderLabel[user.gender]} / 会いたい人:{" "}
            {user.seeking.map((g) => genderLabel[g]).join("・")}
          </Text>
          <Text style={styles.meta}>{user.profile.occupation}</Text>
          <Text style={styles.block}>{user.profile.selfIntro}</Text>
          <Text style={styles.sub}>AIの話し方</Text>
          {personalities.map((p) => (
            <Pressable
              key={p.id}
              style={[
                styles.choice,
                user.personalityId === p.id && styles.choiceOn,
              ]}
              onPress={() => void pickPersonality(p.id)}
            >
              <Text style={styles.choiceTitle}>{p.name}</Text>
              <Text style={styles.meta}>{p.tagline}</Text>
            </Pressable>
          ))}
          <Text style={styles.sub}>会える曜日（手動。Googleカレンダーは後で）</Text>
          <View style={styles.row}>
            {WEEK.map((label, i) => (
              <Pressable
                key={label}
                style={[
                  styles.day,
                  user.availability.weekdays.includes(i) && styles.dayOn,
                ]}
                onPress={() => void toggleDay(i)}
              >
                <Text
                  style={{
                    color: user.availability.weekdays.includes(i) ? "#fff" : colors.ink,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
      <Pressable style={styles.btn} onPress={() => router.push("/verify")}>
        <Text style={styles.btnText}>年齢・本人確認（準備中）</Text>
      </Pressable>
      <Text style={styles.sub}>デモユーザー切り替え</Text>
      <Pressable
        style={styles.btn}
        onPress={() => {
          setUserId("seed_rika");
          void load();
        }}
      >
        <Text style={styles.btnText}>りか（女性・女性希望）で見る</Text>
      </Pressable>
      <Pressable
        style={styles.btn}
        onPress={() => {
          setUserId("user_demo");
          void load();
        }}
      >
        <Text style={styles.btnText}>みなと（男性・女性希望）に戻す</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 10, paddingBottom: 48 },
  title: { fontSize: 22, fontWeight: "700", color: colors.ink },
  name: { fontSize: 18, fontWeight: "700", color: colors.ink },
  meta: { color: colors.muted, lineHeight: 20 },
  block: { color: colors.ink, lineHeight: 22 },
  error: { color: colors.danger },
  sub: { marginTop: 8, fontWeight: "700", color: colors.ink },
  choice: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
  },
  choiceOn: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  choiceTitle: { fontWeight: "700", color: colors.ink },
  row: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  day: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.card,
  },
  dayOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  btn: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.card,
  },
  btnText: { color: colors.ink, fontWeight: "600", textAlign: "center" },
});
