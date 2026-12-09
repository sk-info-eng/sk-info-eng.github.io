# エキナカ案内屋 駅構内3Dナビ（試作）

駅を選ぶと、改札から改札までの道順を立体で案内するWebアプリの試作です。一度開くと電波がなくても起動できます（ホーム画面に追加可）。

- 駅データ: 「東京駅周辺屋内地図データ」「新宿駅周辺屋内地図オープンデータ」「新横浜駅屋内地図オープンデータ」（国土交通省）を加工して作成。出典：国土交通省 高精度測位社会プロジェクト
- 3D表示: three.js r128（MIT License, Copyright 2010-2021 Three.js Authors）
- ホーム・番線・店舗・コインロッカー: © OpenStreetMap contributors。`osm_*.json` は OpenStreetMap のデータを加工したもので、[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) で提供します（国交省データとは別ファイル）。
- 多機能トイレの設備: 東京都「車椅子使用者対応トイレのオープンデータ」（CC BY 4.0）を加工して作成し、`tokyo.json` / `shinjuku.json` のトイレ情報に追記しています。
