# よりそう（Yorisou）

東京の20代社会人向けに、専属AIが相手の提案・日程・お店選びまで仲介するマッチングアプリのMVPです。会う約束の最終承認は、必ず本人が行います。

**English:** Prototype of an AI-mediated dating app for iPhone (Expo) + TypeScript API. Each user has a personal agent (tone presets), builds a profile by chat or pasted summary, gets 3 daily candidates, then date/time and restaurant suggestions. Meetings are never confirmed without explicit user approval. Default AI is a mock; optional [xAI Grok](https://api.x.ai/v1) via `XAI_API_KEY`.

<p>
  <img src="docs/images/home.png" width="220" alt="今日の3人" />
  <img src="docs/images/meeting.png" width="220" alt="約束の確認" />
  <img src="docs/images/chat.png" width="220" alt="プロフィール対話" />
  <img src="docs/images/mypage.png" width="220" alt="マイページ" />
</p>

> 料金（男性 月額およそ 3,980 円、女性無料）と本格的な年齢確認は未実装です。日本の出会い系サイト規制法の整理は [docs/LEGAL.md](docs/LEGAL.md) を見てください。

## できること（MVP）

- 対話または貼り付け文からプロフィール作成。写真は最大9枚
- AI口調を4種類から選択
- 異性・同性どちらも、希望性別の相互一致でマッチ
- 毎日3人の提案と短い理由
- 空き曜日からの日時候補、エリアと店（リンクのみ、予約なし）
- 丁寧な見送り、ブロック、通報
- 年齢確認画面はスタブ

## 構成

```mermaid
flowchart LR
  subgraph phone [iPhone / Expo]
    UI[日本語UI]
  end
  subgraph api [Hono API]
    Auth[デモ認証スタブ]
    Chat[プロフィール対話]
    Match[1日3人]
    Meet[日程と店]
    Auth --> Chat
    Chat --> Match
    Match --> Meet
  end
  subgraph ai [AiProvider]
    Mock[mock]
    Grok[xAI Grok]
  end
  subgraph data [Postgres互換]
    PG[PGlite または DATABASE_URL]
  end
  UI -->|JSON| api
  Chat --> ai
  Meet --> Cal[CalendarProvider 手動 / Google予定]
  Meet --> Venue[VenueProvider モック / HotPepper予定]
  api --> PG
```

- `apps/mobile` — Expo (React Native) + TypeScript
- `apps/api` — Hono + PostgreSQL スキーマ（ローカルは PGlite）
- `packages/shared` — マッチング・日程・店選びの純粋ロジックとテスト

## 動かし方

必要: Node.js 20 以上。Docker は不要です（Postgres を使う場合のみ `DATABASE_URL`）。

```bash
npm install
cp .env.example apps/api/.env
# XAI_API_KEY を空のままにするとモックAIになります
npm test
npm run typecheck
npm run seed
npm run dev
```

別ターミナル:

```bash
npm run dev:mobile
# または Web で確認
npm run web -w mobile
```

- API: `http://127.0.0.1:8787/health`
- アプリは `EXPO_PUBLIC_API_URL`（既定 `http://127.0.0.1:8787`）。実機ではマシンのLAN IPに変えてください
- デモユーザーは「みなと」（27歳・男性・女性希望）。マイページから「りか」（女性・女性希望）に切り替えられます

Grok を使う場合:

```bash
export XAI_API_KEY=xai-...
export AI_PROVIDER=grok
npm run dev
```

本物の Postgres / Supabase を使う場合は `DATABASE_URL` を設定してください。スキーマは `apps/api/src/schema.sql` です。任意で `docker compose up -d`。

## テスト・品質

```bash
npm test          # マッチング・日程・API
npm run typecheck
npm run lint
```

秘密情報はコミットしません。`.env` は gitignore 済みです。ライセンスはリポジトリ所有者が後から決めます。

## ロードマップ

1. Sign in with Apple とセッション
2. 法令に沿った年齢確認・本人確認（eKYC）と公安委員会届出
3. Google Calendar free/busy
4. HotPepper（事前許可）または Google Places
5. 決済（男性課金）
6. プッシュ通知、相手側AIの非同期承認
7. 写真のオンデバイス／サーバ側ビジョン

詳細仕様: [docs/PRODUCT.md](docs/PRODUCT.md) · 法務メモ: [docs/LEGAL.md](docs/LEGAL.md) · 拡張点: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
