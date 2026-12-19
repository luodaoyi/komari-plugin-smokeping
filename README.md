# komari-plugin-smokeping

对齐原版 SmokePing 行为、检测方式、400 天 RRA 存储与烟雾图可视化的 Komari 服务端插件（兼容 Komari `>= 1.6.0`，推荐 `1.7.0+`）。

## 界面预览（Liquid Glass 液态玻璃默认风格）

![Komari SmokePing Liquid Glass 界面预览](docs/assets/liquid-glass-preview.png)

## 特性
- **双风格前端（React 19 + Tailwind v4）**：
  - **Liquid Glass 液态玻璃（默认）**：基于 WebGL2 实时折射引擎（`GlassCard` / `GlassButton` / `GlassTabs`），自动适配亮度并在不支持 WebGL2 时无缝降级 CSS。
  - **Classic 经典实色**：高对比度极简实色风格，与玻璃风格均支持 **自动 / 亮色 / 暗色** 主题切换；后台可设全局默认样式，访客也可在前端右上角随时切换。
- **20 连发突发探测对齐**：支持 `ICMPv6` / `ICMPv4` / `TCP` / `HTTP`，每轮记录完整 RTT 分布与精准丢包率（`0/20 ~ 20/20`），配合 `luodaoyi/komari-zig-agent`（`v0.1.65+`）原生下发与上报；同时自动降级兼容原版 Agent。
- **4 级 RRA 环形持久化存储**（写入 `__storageDir__`，插件升级不丢数据）：
  - `3h`（1m 粒度）· `24h`/`30h`（5m 粒度）· `3d`/`7d`/`10d`（30m 粒度）· `30d`/`400d`（2h 粒度）
- **交互式 SmokePing 烟雾图**：中位实线 + 10 层 20 阶分位烟雾阴影 + 点击激活缩放/拖动平移/双击重置（不抢占页面滚动）。

## 安装方式

### 方式一：通过 Komari 后台「插件市场」自定义源一键安装（推荐）
在 Komari 1.7.0+ 后台进入 **插件管理 → 插件市场 → 市场源设置**，新增市场源：
- **名称**：`SmokePing`
- **URL**：`https://raw.githubusercontent.com/luodaoyi/komari-plugin-smokeping/main/v1.json`

添加后即可在市场中直接搜索安装并自动校验 SHA-256。

### 方式二：手动上传 ZIP
从 GitHub Releases 下载 `smokeping-x.y.z.zip`，在 Komari 后台「插件管理」页面上传并启用即可。

## 本地开发与打包

```bash
npm install
npm run typecheck
npm test
npm run check
npm run pack
```

打包完成后会生成 `.zip` 插件安装包，可在 Komari 后台「插件管理」直接上传安装并启用。
