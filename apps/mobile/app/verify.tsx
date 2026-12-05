import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { api } from "@/lib/api";
import { colors } from "@/constants/theme";

export default function VerifyScreen() {
  const [title, setTitle] = useState("年齢確認");
  const [body, setBody] = useState("読み込み中…");

  useEffect(() => {
    void api.ageVerification().then((r) => {
      setTitle(r.title);
      setBody(r.body);
    });
  }, []);

  return (
    <View style={styles.screen}>
      <Text style={styles.kicker}>MVPスタブ</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      <Text style={styles.body}>
        公的な年齢確認・本人確認（eKYC等）は未接続です。法律上の整理は docs/LEGAL.md にあります。
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 12 },
  kicker: { color: colors.accent, fontWeight: "700" },
  title: { fontSize: 22, fontWeight: "700", color: colors.ink },
  body: { color: colors.ink, lineHeight: 22 },
});
