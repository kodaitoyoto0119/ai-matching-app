import { useCallback, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { api } from "@/lib/api";
import { colors } from "@/constants/theme";

const DEMO_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC";

export default function ChatScreen() {
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [text, setText] = useState("");
  const [paste, setPaste] = useState("");
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await api.chatHistory();
    setMessages(res.messages);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load().catch((e) => setHint(String(e)));
    }, [load]),
  );

  async function send(body: { message?: string; importText?: string }) {
    setBusy(true);
    setHint(null);
    try {
      const res = await api.chat(body);
      setText("");
      setPaste("");
      setHint(`プロフィールを更新（${res.provider}）`);
      await load();
    } catch (e) {
      setHint(e instanceof Error ? e.message : "送信に失敗しました");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>専属AIと、プロフィールをつくる</Text>
      <Text style={styles.lead}>
        質問に答えるか、ChatGPTなどで作った自己紹介を貼って取り込んでください。写真は最大9枚です。
      </Text>
      {messages.map((m, i) => (
        <View
          key={`${m.role}-${i}`}
          style={[styles.bubble, m.role === "user" ? styles.mine : styles.theirs]}
        >
          <Text style={styles.bubbleText}>{m.content}</Text>
        </View>
      ))}
      <TextInput
        style={styles.input}
        placeholder="返答を書く"
        placeholderTextColor={colors.muted}
        value={text}
        onChangeText={setText}
        multiline
      />
      <Pressable
        style={styles.primary}
        disabled={busy || !text.trim()}
        onPress={() => void send({ message: text })}
      >
        <Text style={styles.primaryText}>送る</Text>
      </Pressable>
      <Text style={styles.sub}>自己紹介文の取り込み</Text>
      <TextInput
        style={[styles.input, { minHeight: 100 }]}
        placeholder="ChatGPT等の自己紹介を貼る"
        placeholderTextColor={colors.muted}
        value={paste}
        onChangeText={setPaste}
        multiline
      />
      <Pressable
        style={styles.btn}
        disabled={busy || !paste.trim()}
        onPress={() => void send({ importText: paste })}
      >
        <Text style={styles.btnText}>文章から取り込む</Text>
      </Pressable>
      <Pressable
        style={styles.btn}
        disabled={busy}
        onPress={() =>
          void api
            .addPhoto(DEMO_PNG)
            .then((r) => setHint(r.photoNotes ?? "写真を追加しました"))
            .catch((e) => setHint(String(e)))
        }
      >
        <Text style={styles.btnText}>デモ写真を1枚追加（最大9）</Text>
      </Pressable>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 48, gap: 10 },
  title: { fontSize: 22, fontWeight: "700", color: colors.ink },
  lead: { color: colors.muted, lineHeight: 22 },
  bubble: { borderRadius: 14, padding: 12, maxWidth: "92%" },
  mine: { alignSelf: "flex-end", backgroundColor: colors.accentSoft },
  theirs: { alignSelf: "flex-start", backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  bubbleText: { color: colors.ink, lineHeight: 20 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 12,
    minHeight: 52,
    color: colors.ink,
  },
  primary: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 12,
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
  sub: { marginTop: 8, fontWeight: "700", color: colors.ink },
  hint: { color: colors.good, lineHeight: 20 },
});
