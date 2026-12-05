import { useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api } from "@/lib/api";
import type { Meeting } from "@/lib/types";
import { colors } from "@/constants/theme";

export default function MeetingScreen() {
  const router = useRouter();
  const { payload } = useLocalSearchParams<{ payload: string }>();
  const meeting = useMemo(() => {
    try {
      return JSON.parse(payload ?? "null") as Meeting | null;
    } catch {
      return null;
    }
  }, [payload]);
  const [slotIndex, setSlotIndex] = useState(0);
  const [notice, setNotice] = useState<string | null>(meeting?.notice ?? null);

  if (!meeting) {
    return (
      <View style={styles.screen}>
        <Text style={styles.lead}>約束データがありません。</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>
        {meeting.counterpart?.displayName}さんとの約束案
      </Text>
      <Text style={styles.lead}>
        最終確定はあなただけができます。承認するまで相手との約束にはしません。
      </Text>
      <Text style={styles.sub}>日時の候補</Text>
      {meeting.slots.map((s, i) => (
        <Pressable
          key={s.startsAt}
          style={[styles.choice, i === slotIndex && styles.choiceOn]}
          onPress={() => setSlotIndex(i)}
        >
          <Text style={styles.choiceTitle}>{s.label}</Text>
        </Pressable>
      ))}
      <Text style={styles.sub}>エリアとお店（予約なし）</Text>
      <Text style={styles.body}>
        {meeting.venue.area} · {meeting.venue.genre}
      </Text>
      <Text style={styles.body}>{meeting.venue.name}</Text>
      <Text style={styles.lead}>{meeting.venue.note}</Text>
      <Pressable onPress={() => void Linking.openURL(meeting.venue.url)}>
        <Text style={styles.link}>お店のページを開く</Text>
      </Pressable>
      <Pressable
        style={styles.primary}
        onPress={() =>
          void api.approveMeeting(meeting.id, slotIndex).then((r) => {
            setNotice(`確定しました（${r.selectedSlot.label}）`);
          })
        }
      >
        <Text style={styles.primaryText}>この内容で確定する</Text>
      </Pressable>
      <Pressable
        style={styles.btn}
        onPress={() =>
          void api.declineMeeting(meeting.id).then((r) => {
            setNotice(r.message);
          })
        }
      >
        <Text style={styles.btnText}>丁寧に見送る</Text>
      </Pressable>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <Pressable onPress={() => router.back()}>
        <Text style={styles.link}>戻る</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 10, paddingBottom: 88 },
  title: { fontSize: 22, fontWeight: "700", color: colors.ink },
  lead: { color: colors.muted, lineHeight: 22 },
  sub: { marginTop: 8, fontWeight: "700", color: colors.ink },
  body: { color: colors.ink, lineHeight: 22 },
  choice: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
  },
  choiceOn: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  choiceTitle: { fontWeight: "700", color: colors.ink },
  link: { color: colors.accent, fontWeight: "700" },
  primary: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
  },
  primaryText: { color: "#fff", fontWeight: "700" },
  btn: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    backgroundColor: colors.card,
  },
  btnText: { color: colors.ink, fontWeight: "600" },
  notice: { color: colors.good, lineHeight: 22 },
});
