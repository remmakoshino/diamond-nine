# 熱闘！ダイヤモンドナイン 〜青春の一球〜

> **HTML5 ブラウザ野球育成シミュレーション**

[![Deploy to GitHub Pages](https://github.com/remmakoshino/diamond-nine/actions/workflows/deploy.yml/badge.svg)](https://github.com/remmakoshino/diamond-nine/actions/workflows/deploy.yml)

**🎮 [今すぐプレイ](https://remmakoshino.github.io/diamond-nine/)**

---

## ゲーム概要

「熱闘！ダイヤモンドナイン」は、高校野球の 3 年間を追体験する育成シミュレーションゲームです。プレイヤーは **星凪高校** 野球部の選手となり、日々の練習で能力を磨き、チームメイトとの絆を深め、ライバルたちと激闘を繰り広げながら、プロ野球ドラフト指名を目指します。

画像素材を一切使わず、**Canvas 2D API によるプログラム描画**と **Web Audio API による動的サウンド生成**だけで構成された、完全自己完結型のブラウザゲームです。

---

## ストーリー

### 舞台

春 ── 新学期。あなたは **星凪高校** 野球部に入部した新入生。チーム戦力は全国的には中堅レベルだが、個性豊かな仲間たちとともに甲子園を目指す。

### 登場人物

#### チームメイト

| 名前 | ポジション | 特徴 |
|------|-----------|------|
| **朝比奈 陽太** | 外野手 | 俊足の 1 番打者。明るいムードメーカー |
| **鷹宮 凛** | 捕手 | 頭脳派の女房役。冷静なリードが持ち味 |
| **武藤 剛** | 内野手 | 豪快なパワーヒッター。チームの主砲 |
| **瀬戸 純** | 投手 | バランス型のオールラウンダー |

#### ライバル

| 名前 | 所属 | 特徴 |
|------|------|------|
| **龍崎 翔** | 帝星学園（戦力 9/10） | スライダーとフォークを操る絶対的エース |
| **氷室 蒼馬** | 北嶺高校（戦力 7/10） | カーブ・チェンジアップ・スライダーの技巧派サウスポー |
| **金城 大地** | 南洋学院（戦力 8/10） | パワー S の圧倒的長距離砲 |

#### ヒロイン

| 名前 | 立場 | 性格 |
|------|------|------|
| **桜庭 ひなた** | 野球部マネージャー | 天然で朗らか。才能「回復力」を解放 |
| **黒瀬 凛花** | 同級生（文芸部） | クールで毒舌。才能「集中力」を解放 |

### 3 年間の流れ

1 年目から 3 年目まで、**月 4 〜 12 月**（各月 4 週 = 年間 36 ターン相当）を繰り返し、夏の甲子園予選・秋季大会・冬季合宿を経て最終的にプロドラフト評価で結末が決まります。

---

## ゲームシステム

### 基本サイクル

```
練習 → 能力UP → イベント発生 → 大会 → 試合 → 評価
  ↑                                            |
  └────────────── 繰り返し ─────────────────────┘
```

### 練習 & 育成

| コマンド | 体力消費 | 効果 |
|---------|---------|------|
| 打撃練習 | 15 | 打撃 SP 獲得 |
| 投球練習 | 15 | 投球 SP 獲得 |
| 走守練習 | 15 | 走塁・守備 SP 獲得 |
| 筋力トレーニング | 25 | 汎用 SP 獲得 |
| 特訓 | 35 | 高 SP（故障リスクあり）|
| 休息 | — | 体力 +30 回復 |
| 遊ぶ | 5 | やる気大幅 UP |
| デート | — | 好感度 UP・やる気 UP |

- **タッグ練習**: 好感度 30 以上の仲間と一緒に練習すると SP ボーナス
- **コンボ練習**: 同じ NPC と連続練習でさらにボーナス倍率
- **センス**: ポジティブ / ネガティブでランクアップコストが変動

### 能力ランクシステム

```
G → F → E → D → C → B → A → S
```

必要 SP: 10 → 20 → 40 → 60 → 100 → 150 → 250

### やる気（コンディション）

| 状態 | SP 倍率 | 能力補正 |
|------|---------|---------|
| 絶好調 🔥🔥 | ×1.5 | +10% |
| 好調 🔥 | ×1.2 | +5% |
| 普通 | ×1.0 | ±0% |
| 不調 💧 | ×0.8 | −5% |
| 絶不調 💧💧 | ×0.5 | −10% |

### 才能（特殊能力）

ゴールド・ブルー・レッドの 3 段階。練習やイベントで獲得し、試合中に自動発動。

- **打撃系**: 天才打者（カーソル回復速度 UP）、チャンスメーカー（走者時パワー UP）、ファウルヒット など
- **投球系**: 奪三振、鉄腕（スタミナ消費減）、ピンチに強い など
- **育成系**: 練習の鬼（SP +20%）、回復力（休息効率 UP）、ムードメーカー（やる気安定）など

### 試合

- **9 イニング制**: 1・4・7 回はプレイヤーが打席 or 投球を操作
- **リアルタイムスコアボード**: イニングごとの得点経過表示
- **スカウト登場**: スカウト評価 30 以上で試合後にスカウトが出現
- **タイミングジャッジ**: ジャスト / 早い / 遅い の 3 段階判定

### エンディング（マルチエンディング）

| エンディング | 条件 |
|-------------|------|
| チーム優勝 & ドラフト 1 位 | 勝利数 6 以上 + 評価 70 以上 |
| ドラフト 1 位 | 評価 80 以上 |
| ドラフト中位 | 評価 65 以上 |
| ドラフト下位 | 評価 50 以上 or 35 以上 |
| ドラフト外 | 上記いずれも未達 |

---

## 操作方法

### 基本操作

- **タップ / クリック**: メニュー選択、ボタン押下
- **スワイプ**: リスト・ステータス画面のスクロール

### 打撃シーン

1. 画面上のカーソル（ミートランクに応じた円）をタップで移動
2. 投球が来たタイミングでスイング → タイミング判定
3. カーソルとボールの重なりで打球結果が決定

### 投球シーン

1. 球種を選択
2. 投球コースをタップで指定
3. 能力値に応じたブレが加わり結果判定

> スマートフォン縦持ち推奨（720×1280 基準、320×480 〜 1080×1920 対応）

---

## 技術スタック

| レイヤー | 技術 |
|---------|------|
| ゲームエンジン | **Phaser 4** |
| 言語 | **TypeScript 6** |
| ビルドツール | **Vite 8** |
| グラフィック | Canvas 2D API（プログラム描画・画像素材なし）|
| サウンド | Web Audio API（動的波形生成・SE 8 種 + BGM 4 曲）|
| フォント | M PLUS Rounded 1c（Google Fonts）|
| CI/CD | GitHub Actions → GitHub Pages |
| ホスティング | GitHub Pages |

### 主な特徴

- **外部画像ゼロ**: キャラクター・フィールド・UI すべてプログラムで描画
- **外部音声ゼロ**: タイトル / 練習 / 試合 / イベント BGM を Web Audio API で動的生成
- **完全クライアントサイド**: サーバー不要、localStorage にセーブ

---

## アーキテクチャ

### ディレクトリ構成

```
src/
├── main.ts                    # エントリポイント（Phaser Game 初期化）
├── config.ts                  # Phaser 設定（解像度・スケール・入力）
│
├── scenes/                    # 画面（Phaser Scene）
│   ├── BootScene.ts           #   起動・アセット準備
│   ├── TitleScene.ts          #   タイトル画面
│   ├── CharacterCreateScene.ts #  キャラ作成（名前・ポジション・外見）
│   ├── RisshiScene.ts         #   メインハブ（コマンド選択）
│   ├── PracticeScene.ts       #   練習選択
│   ├── PracticeAnimScene.ts   #   練習アニメーション・結果表示
│   ├── AbilityUpScene.ts      #   能力ランクアップ
│   ├── EventScene.ts          #   イベント表示・選択肢
│   ├── BattingScene.ts        #   打撃ミニゲーム
│   ├── PitchingScene.ts       #   投球ミニゲーム
│   ├── MatchScene.ts          #   9 イニング試合進行
│   ├── ResultScene.ts         #   試合結果・成績表示
│   └── EndingScene.ts         #   エンディング（マルチ分岐）
│
├── risshi/                    # 育成コアシステム
│   ├── RisshiManager.ts       #   ターン実行・スケジュール管理
│   ├── PracticeSystem.ts      #   SP 計算・タッグ / コンボ
│   ├── TalentSystem.ts        #   才能定義・効果計算
│   ├── EventSystem.ts         #   ランダム / 固定 / キャラ / 恋愛イベント
│   ├── RelationshipSystem.ts  #   好感度・デート・才能解放
│   └── ConditionSystem.ts     #   やる気・故障・体力管理
│
├── baseball/                  # 野球メカニクス
│   ├── BattingSystem.ts       #   打撃判定・カーソル・タイミング
│   ├── PitchingSystem.ts      #   投球制御・変化量計算
│   ├── MatchEngine.ts         #   試合シミュレーション・成績記録
│   ├── FieldRenderer.ts       #   グラウンド描画
│   └── PitchTypes.ts          #   10 球種定義
│
├── characters/                # キャラクターデータ
│   ├── PlayerData.ts          #   選手データ構造・初期値
│   ├── NPCData.ts             #   仲間 4 人・ライバル 3 人・ヒロイン 2 人・全 8 校
│   ├── PlayerGenerator.ts     #   2 頭身キャラ生成
│   └── FaceGenerator.ts       #   顔パーツ描画
│
├── ui/                        # UI コンポーネント
│   ├── CommandMenu.ts         #   アクション選択メニュー
│   ├── DialogBox.ts           #   テキスト / 台詞表示
│   ├── GaugeBar.ts            #   HP / SP ゲージバー
│   ├── StatusPanel.ts         #   ステータス全体表示
│   └── ResponsiveLayout.ts    #   レスポンシブ座標計算
│
├── animations/                # エフェクト
│   ├── BatSwingEffect.ts      #   スイング軌跡
│   ├── HitEffect.ts           #   打球インパクト
│   ├── PitchEffect.ts         #   投球軌道
│   └── EventEffect.ts         #   イベント演出
│
└── utils/                     # ユーティリティ
    ├── constants.ts            #   定数・型定義・カラーパレット
    ├── AudioGenerator.ts       #   SE / BGM 動的生成
    └── SpriteGenerator.ts      #   動的スプライト生成
```

### シーンフロー

```
BootScene → TitleScene → CharacterCreateScene
                                  ↓
                            RisshiScene（メインループ）
                          ┌───┬───┼───┬───┐
                          ↓   ↓   ↓   ↓   ↓
                      Practice Event Match AbilityUp Date
                          ↓         ↓
                    PracticeAnim  Batting/Pitching
                          ↓         ↓
                       Event    ResultScene
                                    ↓
                              EndingScene
```

### データフロー

```
RisshiManager        ← PracticeSystem     (SP 計算)
  ├── TalentSystem   ← RelationshipSystem (才能解放判定)
  ├── EventSystem    ← ConditionSystem    (やる気・故障)
  └── MatchEngine    ← BattingSystem      (打撃判定)
                     ← PitchingSystem     (投球判定)
```

セーブデータは **localStorage** に JSON 形式で保存。v1 → v2 の自動マイグレーション対応。

---

## 開発

### 必要環境

- Node.js 22+
- npm

### セットアップ

```bash
git clone https://github.com/remmakoshino/diamond-nine.git
cd diamond-nine
npm install
```

### コマンド

```bash
npm run dev       # 開発サーバー起動（HMR 対応）
npm run build     # TypeScript チェック + プロダクションビルド
npm run preview   # ビルド結果のプレビュー
```

### デプロイ

`main` ブランチへの push で GitHub Actions が自動実行され、GitHub Pages にデプロイされます。

---

## ライセンス

ISC
