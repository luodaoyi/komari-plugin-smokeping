# komari-plugin-smokeping

对齐原版 SmokePing 行为、检测方式、400 天 RRA 存储与烟雾图可视化的 Komari 服务端插件（兼容 Komari `>= 1.6.0`，推荐 `1.7.0+`）。

## 特性
- **20 连发突发探测对齐**：支持 `ICMPv6` / `ICMPv4` / `TCP` / `HTTP`，每轮记录完整 RTT 分布与精准丢包率（`0/20 ~ 20/20`），配合 `luodaoyi/komari-zig-agent` 原生下发与上报。
- **4 级 RRA 环形持久化存储**（写入 `__storageDir__`，插件升级不丢数据）：
  - `3h`（1m 粒度）· `30h`（5m 粒度）· `10d`（30m 粒度）· `400d`（2h 粒度）
- **SmokePing 经典烟雾图**：中位实线 + 10 层 20 阶分位烟雾阴影 + SmokePing 丢包色阶条 + 悬停详情 + 四图同屏对比。
- **零外部依赖前端**：内置亮色经典 / 暗色主题切换，支持公开看板页与管理员靶点配置页。

## 本地开发与打包

```bash
npm install
npm run typecheck
npm test
npm run check
npm run pack
```

打包完成后会生成 `.zip` 插件安装包，可在 Komari 后台「插件管理」直接上传安装并启用。
