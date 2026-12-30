# RIG NOTE の設計と検証

2026年12月29日調査。対象は国際420級と470級。艇体・マスト・帆・ワイヤー・乗員が異なる艇に、資料の数値をそのまま当てはめない。練習図で試す値と、実艇で確認した値を分ける。

## 練習を通してできるようにすること

| 使う人 | できたと判断する場面 |
| --- | --- |
| 初めて使う選手 | 420でレーキを6,110から6,080 mmに短くし、破線の基準よりマストトップが艇尾側に動くと読める。試す箇所を決め、実測欄には自分で測った値だけを入れる。 |
| 同じ艇で繰り返すペア | 一人が基準点を揃えて測り、一人が艇名・計器・左右と前方の目盛・基準印を確認する。変更は一つに絞る。並走後、同じ記録に追記し、前回の次案と設定を見て再測定できる。 |
| 指導者 | 比較する2件を選び、意図した変更と連動して変わった寸法、条件の違い、未測定を説明できる。次回に揃える条件を一つ決める。別艇を開いても記録が混ざらず、再読込やバックアップから戻せる。 |

並走では同じ相手・コースで、位置を入れ替えて再確認する。角度を揃えたときの相対艇速と、速さを揃えたときの上り角度は別々に観察する。風・波の変化や操艇の違いも残す。これらは練習の進め方案で、観察だけから因果や最適値を判定しない。

## 資料と適用条件

原典を参照し、説明・図・処理は本アプリ用に作成した。資料の表、写真、他製品のソースコードは転載していない。

| 原典 | 今回の判断 |
| --- | --- |
| [North Sails Japan 420 M11 / M12 p.1](https://www.northsails.co.jp/wordpress/wp-content/uploads/2026/03/420-M12-Tuning-Guide_j.pdf) | 基本例のレーキ6,110 ±10 mm、プリベンド60 ±5 mmとサイドの条件を分けた。31〜31.5は黒ゲージ、2.5 mm・1×7ハード、くさびなし。練習の6,080 mmは変化を見る操作例。風域を問わず勧める値にはしない。 |
| [North Sails 420 Tuning Guide](https://www.northsails.com/en-au/blogs/north-sails-blog/420-tuning-guide) | 日本語版の長さの段落に480cm、後退量の段落に480mmと記載が混在。英語版の Spreader Length と後者が一致するため480 mmを採用。指定ステップと長さで D は約170〜180 mm。硬さ・乗員で変わるため自動判定しない。 |
| [Doyle International 420 CM 19 / 24–25 p.1](https://www.doylesails.com/wp-content/uploads/2025/09/Doyle-Sails-420-Tuning-Guide.pdf) | メジャーの高さの確認、黒帯に当てたハリヤードとマスト溝の間隔、ゲージの同一個体・同一高さを参考にした。4,900 mmはこの測り方での校正用。Northの設定表とは組み合わせない。 |
| [North Sails Japan 470 日本語版 p.2](https://www.northsails.co.jp/wp/wp-content/uploads/2019/03/470_tuning_guide_0901.pdf#page=2) | 前後のベンドと横曲がりを区別。プラーを解放する測定と、帆走時のプラー操作を分離。ゲージやワイヤー別の目盛換算は行わない。 |
| [North Sails Japan 470 英語旧版 p.2](https://colorcode.northsails.com/sailing/wp-content/uploads/2017/05/470_tuning_guide_e01.pdf#page=2) | 0〜7 m/s のレーキ6,720〜6,740 mm、標準レーキのM7とA4のプリベンド40〜50 mm、Mackayのステップを練習図の例にした。A9は70〜75 mm。黒帯間の糸を使う手順と日本語版のハリヤードを使う手順の混用を避ける。 |
| [Seldén 420 Rigging Pack](https://dinghy.seldenmast.com/products/420-complete-rigging-pack)・[470 Manual p.5 掲載例](https://www.waterwind.it/new/images/pdf/Manuale_470.pdf#page=5) | フォアステイとジブハリヤードは別の部品。ジブ内のワイヤーが荷重を受ける艤装例がある。現艇の荷重分担は図から決めず、揚げた状態・測った側・引き量の印を記録する。 |
| [Saskia Clark, Boatspeed](https://fernhurstbooks.com/knowledge_centre/41/boatspeed_by_saskia_clark)・[US Sailing 掲載 Speed & Smarts p.6](https://www.ussailing.org/wp-content/uploads/2018/02/Speed-Smarts-SE-001-New.pdf#page=6) | 印・ピン位置、条件、帰着時の観察を残す理由と、他艇との比較を参考にした。順位や点数には集約しない。 |

### 調整後にペアで確かめること

| 一つ変える箇所 | 見る反応 | 揃える条件・測り直す箇所 |
| --- | --- | --- |
| レーキ | 距離が短くなるとトップは後ろへ。オーバーパワー時のヒールと、加速・上り角度を見る | 同じメジャー取付点、規定のリグテンション。左右・前方の目盛、プリベンド。470はプラー解放 |
| 左右サイド | 支えとマストの横曲がり、ジブのたわみが変わりうる | 同じ高さで左右、マストの左右の傾き、レーキ、前方の張り、プリベンド。左右差だけで調整量を指示しない |
| フォアステイ・ジブハリヤード | どちらが前方を支えるかで反応が変わる。ジブ前縁のたわみを観察 | ジブの有無、基準印、実際に測ったワイヤー、左右サイド、レーキ |
| スプレッダー長・後退量 D | 長さは横曲がり、D は前後の曲がりに関係する | 長さと角度の左右差、同じ張力・レーキで D とプリベンドを測り直す |
| プリベンド | 大きいほど同じメインの中央が浅くなりやすい | 基準線とスプレッダー高さ、張力・D・ステップ、帆走時のしわ |
| 420のくさび・470のプラー | 前への曲がりを抑えるとメイン下部に深さが残りやすい | 420は入れる前の隙間と総厚、470は解放時のレーキ・プリベンドと基準印。バングを揃えて観察 |

反応は条件付きの傾向。特に前後プラーの百分率と目盛、フォアステイとジブラフの荷重配分、D とベンド量に共通の換算式は置かない。図は選んだ操作以外の寸法を自動変更しない。

## 参考にした記録システム

| 一次資料 | 効く仕組みと採否 |
| --- | --- |
| [Sailflow](https://github.com/rjdscott/sailflow)・[ログの入出力](https://github.com/rjdscott/sailflow/blob/main/src/lib/logExport.ts) | 操作の種類と観察を分け、読込時に形式を検証して未記録を保つ。旧データの復元と模式図の境界に採用。対象艇種の違う速度予測と数値は採用しない。 |
| [Signal K Logbook](https://github.com/meri-imperiumi/signalk-logbook)・[記録の更新](https://github.com/meri-imperiumi/signalk-logbook/blob/main/plugin/entryFields.js) | 条件と追記を一つの記録に保つ。帰着後に同じ記録を開く導線に採用。艇載計器への接続やサーバーは前提にしない。 |
| [Spinlock Rig-Sense App Instructions pp.1–6](https://a.spinlockcdn.com/5zhir2p3fc88f104mqfmegou89rg) | 過去の設定を起点にして測定の段取りを省ける。実測の再利用は誤認を招くため、前回の値を別枠に出し、計器類だけ確認後に転記できるようにした。端末保存と書き出しも明示した。 |
| [IB-Sailing Sail Logger](https://ib-sailing.com/sail-logger-app/) | 海上で出来事を短く記録し、後から振り返る。帰着後の記入欄へ直接移動できるようにした。GPS・姿勢の連続記録や外部共有は今回の仮説検証に必須でないため見送った。 |

## 架空艇を使う再現手順

開始時点の `693f28c` と変更後を、独立したブラウザ保存領域で確認する。実艇での学習効果や時間短縮は未測定。

| 操作 | 開始時点 | 変更後に求める結果 |
| --- | --- | --- |
| 420の2艇目で右舷30.5を保存。次回は右舷を測らない | 30.5が残り差0 | 空欄のまま。比較表は「—」 |
| 前は0 kt・フラット、後は12 kt・波あり。レーキ6,110→6,080 mm | 数値と一般的な注意のみ | −30 mm と風速・海面の相違を併記。欠測と実測0を区別 |
| `?boat=420` から2艇目に2件記録し再読込・復元 | 先頭艇の0件に戻る | 選択した艇の2件を表示 |
| 旧版でレーキに `6e3` と入力して再読込 | 全艇の読込停止 | 旧下書きは6000に復元。新規の指数表記は入力時に訂正を促す |
| くさび実測13 mmを図に読み込み、帆の練習リンクを確認 | 65がURLに入る | 練習用の0で開く。別に15 mmへ操作した場合は75、基準に戻すと0 |
| 端末の保存失敗・別タブ更新・壊れたJSON | 読込不能時は復元も停止 | 競合時は上書きせず退避。破損時は原文の退避と正常なバックアップへの復帰が可能 |
| 420を一度開き、準備後にローカル配信を停止して470を開く | オフライン用の配信処理なし | 風速0とアフトプラーの印を下書きに保持。再読込、記録、再接続後も確認 |

## 別の条件で比較を再開する検証

2026年12月30日、上記のDoyle 420 p.1、North Sails Japan 470 p.2、Saskia Clark の記録方法を再確認した。ゲージの個体・計測位置やワイヤーの違いは目盛の解釈に関わる。出艇前後の値と風・波、相手に対する走りを分けて読めることを確認する。計測条件の自由記述から基準点の一致を自動認定したり、艇速の改善やその原因を判定したりしない。

比較元は `89fcf51`。ローカルでアプリの準備後に配信を停止し、同じタブで「次回に使う」から2回分を追記した。3回ともレーキの基準点は同じ。#2ではゲージをAからBに変え、片舷を空欄にした。#3では#1と同じゲージを使い、レーキを逆向きに変更。#1と#2を選び直して再読込した。いずれも架空の入力で、推奨値を示すものではない。

| 場面 | 変更前の再読込後 | 変更後の再読込後 |
| --- | --- | --- |
| 420、#1から#2で風速7→11 kt、レーキ6,100→6,075 mm。相手は同じ | #1と#3に戻り、差は＋15 mm。風速と計器の注意が消えた | #1と#2のまま−25 mm。左舷はゲージ違いで比較外、右舷は片方のみ。風速の違いを表示 |
| 470、#1から#2で風速はともに12 kt、海面と並走相手が変化。レーキ6,690→6,730 mm | #1と#3に戻り、差は−20 mm。相手の違いが消えた | #1と#2のまま＋40 mm。右舷はゲージ違いで比較外、左舷は片方のみ。海面と並走艇・コースの違いを表示 |

変更前も正しい組を選んでいる間は、別ゲージの引き算と未測定のゼロ扱いを防げていた。今回の変更では比較する記録のIDを艇別に保持し、表の「設定・実測」と「帆走」の双方に記録番号を表示する。「速い」は各回の並走艇に対する観察で、この2例ではレーキだけの効果とは言えない。再現試験は `tests/offline.cjs`。ブラウザ上の表示と操作の検証に限り、初見の選手が自力で説明できるか、海上で同じ走りを再現できるかは未確認。

## 実測と観察を区別するための再点検

2026年12月30日。比較元は `f310009`。前節の再読込に加え、ブラウザを終了して別のプロセスから開く試験を追加した。以下の数値は原典の条件を示すものと、試験のために入力したものを区別している。

### 原典の見直し

| 資料 | 確認事項と画面への反映 |
| --- | --- |
| [North 420 M11 / M12 p.1](https://www.northsails.co.jp/wordpress/wp-content/uploads/2026/03/420-M12-Tuning-Guide_j.pdf)・[英語版 Spreader Length](https://www.northsails.com/en-us/blogs/north-sails-blog/420-tuning-guide)・[Speed Sails p.1](https://www.420sailing.org.uk/docs/420.pdf) | 日本語版のステップは2,820〜2,830 mm。長さの単位は前述のとおり後退量の段落と英語版で交差確認した。別のガイドには470 mmを基準にする例もある。480 mmを全艇の正解にはしない。「板なし」と隙間を埋めた「中立」を区別し、実測0 mmで板を描かない。 |
| [North 470 旧英語版 p.2](https://colorcode.northsails.com/sailing/wp-content/uploads/2017/05/470_tuning_guide_e01.pdf#page=2)・[日本語版 p.2](https://www.northsails.co.jp/wp/wp-content/uploads/2019/03/470_tuning_guide_0901.pdf#page=2)・[Mackay Boats](https://mackayboats.com/index.cfm/news/470-tuning-guide-just-fast/category/classes/vx-air/) | 英語版の風域表と乗員別の本文は別条件。図は0〜7 m/sの表の範囲内、ステップはMackayの3,095 ±10 mmから3,100 mmを選択。マストの銘柄・個体差を図で再現できないため、別マストの記録を同一の模式図に重ねない。 |
| [International 420 Basic Rigging Guide pp.9–11](https://www.wakayama-sailing.org/420/International_420_Basic_Rigging_Guide_1.pdf#page=9)・[Gurevitch 470 pp.4–5](https://www.waterwind.it/new/images/pdf/Manuale_470.pdf#page=5)・[Seldén 420](https://dinghy.seldenmast.com/products/420-complete-rigging-pack) | 前縁内のワイヤーで支える艤装例。常設のフォアステイ、ジブ前縁、ジブを揚げる索を区別する。図の線間隔や印の動きは説明用。ジブの状態が分からないときに前方の目盛差を保留するのは本アプリの判断。 |
| [Loos PT-1M](https://loosco.com/product/sanlo/rod-rigging-gauge-professional-models-pt-1m/)・[取扱説明書](https://loosco.com/wp-content/uploads/2025/05/INST-07-9.18.18.pdf)・[Doyle 420 p.1](https://www.doylesails.com/wp-content/uploads/2025/09/Doyle-Sails-420-Tuning-Guide.pdf) | PT-1Mの対象径は2.5、3、4 mm。Loosの荷重換算には線材と構成の前提がある。径だけから荷重を求めず、Doyleの測定高さ・個体の注意も踏まえ、同条件での目盛の引き算に限る。 |
| [Greg Fisher, Speed Test Your Way to the Top](https://www.sailingworld.com/how-to/speed-test-your-way-to-the-top/)・[Saskia Clark, Boatspeed](https://fernhurstbooks.com/knowledge_centre/41/boatspeed_by_saskia_clark) | 片艇を基準として一つずつ試し、反復して風上・風下を交代する根拠はFisher。波や風の振れ、操舵による差もある。前節で挙げたUS Sailing掲載記事は主にレース前の戦略確認で、調整の因果を示す資料には用いない。 |
| [Spinlock Rig-Sense](https://www.spinlock.co.uk/de/eur/articles/now-live-the-new-spinlock-rig-sense-app)・[Sailflow](https://github.com/rjdscott/sailflow/blob/main/src/lib/logExport.ts)・[Signal K Logbook](https://github.com/meri-imperiumi/signalk-logbook/blob/main/plugin/entryFields.js) | 過去設定の比較、欠測とゼロの区別、同一記録の更新を再確認した。自動計測や外部送信は追加しない。 |
| [MDN sessionStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage)・[CacheStorage.match](https://developer.mozilla.org/en-US/docs/Web/API/CacheStorage/match)・[保存容量と削除](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) | 同じタブの再読込と再起動を別々に確認する。準備完了を出す前に7ファイルを読み返す。通常のキャッシュを使えない場合はアプリ本体だけをIndexedDBに保存する。端末によるデータ削除を防ぐ保証はない。 |

### 操作で確認すること

| 利用場面と架空の入力 | 変更前 | 変更後 |
| --- | --- | --- |
| 初回。420・470でフォアとジブハリヤードを切り替え、同じ段階まで動かす | 拡大図は同じ1本の曲線 | 操作する索と前縁の位置を分けて表示。実測は艇首を上にして左舷と右舷を入力 |
| 初回。420のレーキ欄に6.11と入力 | 6,110 mmとの比較で−6,103.89 mm | mmの記入例を示して訂正を待つ。旧記録の桁不足も差から除外 |
| 繰り返すペア。保存済み記録の編集中に図で別のテーマを選ぶ | 元の実測が残り、保存すると過去の記録を更新 | 確認後に参照元と新規記録を分離。キャンセルすれば編集を継続 |
| 指導者。470で両回ともジブの状態が空欄。前方24→29、左舷30→32、右舷は後が空欄 | 前方も＋5目盛 | 前方だけジブの状態を確認。左舷は＋2目盛、右舷は前のみ |
| 指導者。基準点を変えて6,110→6,080 mm | −30 mmと重ね図を表示 | 記入値を表に残し差と重ね図を保留。基準点が同じでマストだけ違う場合は記入値の差を残す |
| 再開。470で同日3回のうち1回目と2回目を選択。ブラウザを終了しローカル配信停止中に再起動 | Chromiumでは1回目と3回目の＋20 mm。WebKitの永続プロファイルでは本体を再読込できない場合があった | 1回目と2回目の−15 mm。下書きの右舷0と風速0も保持 |

別の例での再確認は `tests/field.cjs` にある。470でマストをM7からM7+へ、風向を東から南東へ、ペアを組Aから組Bへ変更した。6,755 mmに対して6.725を入力してから6,725 mmに訂正。基準が印Aと印Bなら差は出ず、同じ印Aに訂正すると記入値の差は−30 mm。マストが違うので重ね図は出ない。バックアップを復元した後も風向とペアを両方確認できる。

計測条件の判定は両端の空白を除いた記述の一致による。一方だけに記述があるときも保留する。両方空欄なら記入値の比較に限る。表記ゆれ、ゲージの実物、計器の校正、同じ測り方であったかは自動判定できない。レーキとステップの1,000 mm未満を訂正対象にするのは、この2艇種での桁違いを見つけるための入力上の判断で、メーカーの許容値ではない。

## 図と手元の値を照合する操作試験

2026年12月30日。変更前は `5520793`。以下は架空の入力で、船体や帆に対する推奨値ではない。

- 初回の選手。420で「後退量 D」を選んで「実艇での測り方」を開き、その下から記録に進む。以前は経路によって調整箇所が空欄になった。記録への入口を統合し、測る位置と記入欄を同じ項目から決定する。図の数値は転記しない。ジブハリヤードは引いた印の欄、フォアステイは前方の張りの欄を示す。
- 同じ艇を使うペア。420でレーキ6,112 mm、左右31.5と31目盛、ゲージAで1回目を保存。「次回に使う」で同じ基準点を記入し、ゲージBに変更。入力中からサイドの目盛は比較外。今回の右舷は空欄のまま、左舷32、レーキ6,082 mmを保存。図に重ねた後に左、右と押すと、以前は6,080→6,085 mmだった。通常目盛の間にも読み込んだ値を残すことで6,080→6,082 mmになる。読み込んでいない寸法は練習値。
- 指導者。風を9→14 kt、海面を小波→波あり、相手を青艇→黄艇とし、2回目は相手より速かったと記録。レーキは−30 mm、左舷はゲージ違い、右舷は前のみ。設定差と帆走条件を分けて、波と相手の変化も表の手前に表示する。相手比の結果から原因を推定しない。

基準点の記述は [Doyle 420 p.1](https://www.doylesails.com/wp-content/uploads/2025/09/Doyle-Sails-420-Tuning-Guide.pdf) のトランサム上縁中央と [North 470 日本語版 p.2](https://www.northsails.co.jp/wp/wp-content/uploads/2019/03/470_tuning_guide_0901.pdf#page=2) のプラーを解放する例に対応。艇・メーカーごとの指定を優先する。画面では [W3Cの操作対象サイズ](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) と [狭幅のリフロー](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) を参考に、主要操作の44 CSS pxと幅320 CSS pxでの表示を確認する。実機で濡れた指を使った試験、授業での効果測定、WCAG全項目の監査は含まない。
