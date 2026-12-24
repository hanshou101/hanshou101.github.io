# 新火

严崇文的个人站。一条提交曲线转成一只瓶子，烧一夜，碎一回，用金补上，最后摆进茶席。

全部画面是原生 WebGL2，全部声音是 Web Audio 现场合成，没有图片、模型和音频素材，没有运行时依赖。

## 跑起来

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # 产物在 dist-site/
npm run preview    # http://127.0.0.1:4173 看产物
```

把 `dist-site/` 里的文件放到站点根目录即可。构建只产首页自己的文件，不碰线上已有的其他目录。

## 改哪里

| 想改 | 去这里 |
| --- | --- |
| 页面文案、作品与朋友的介绍、链接、每一幕的长短（`--vh`） | `index.html` |
| 库房清单 | `src/ui/sheets.ts` |
| 提交曲线、任务分布 | `materials/raw-data/`，然后 `npm run data` |
| 四篇长文 | `materials/articles/`，然后 `npm run data` |
| 某一幕的机位、灯光、时间点 | `src/scene/direct.ts` |
| 配乐与音效 | `src/audio/` |
| 留言、点赞、访问统计 | `src/ui/api.ts` |

**改过中文之后要跑一次 `npm run fonts`。** 字体按页面实际用字裁过，新字不重裁会掉回系统字体。

## 几个约定

- 全片进度叫 `S`，整数部分是第几幕，小数部分是这一幕走了多少；十八幕对应 `index.html` 里的十八个 `section[data-s]`。开发时可以用 `/?s=12.5` 直接跳过去。
- 帧率掉下来时会自动降渲染分辨率，不减效果。没有 WebGL2 的浏览器得到一份纯文字版。
- 接口断了页面照常，留言墙和计数悄悄收起。
- 电话号码不在源码和产物里出现明文，点了才拼。

## 字体

朱雀仿宋（Copyright 2023 JadeFoci，璇玑造字出品，SIL OFL 1.1）；汇文明朝体（公有领域）。原始字库在 `fonts-src/`。
