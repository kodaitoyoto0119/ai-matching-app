# アーキテクチャ補足

## AIプロバイダ

`apps/api/src/ai/` に `AiProvider` があります。

- `mock` … キーなしで動く。キーワード抽出 + 定型の次質問
- `grok` … `XAI_API_KEY` があるとき。`https://api.x.ai/v1/chat/completions`（OpenAI互換）

`AI_PROVIDER=mock|grok` で上書きできます。

## カレンダー

`CalendarProvider`（`manual` / `google`）。MVPは手動の曜日。Googleはスタブで、同じ `listBusy()` を後から実装します。

## 店舗

`VenueProvider`（`mock` / `hotpepper` / `google_places`）。MVPは東京エリアのモックと Google マップ検索URL。
