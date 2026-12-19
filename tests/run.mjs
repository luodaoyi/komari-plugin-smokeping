import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildBucketFromRtts, computeRangeLegend, mergeBuckets } from "../src/stats.ts";
import { SmokeStore } from "../src/store.ts";
import { renderSmokeSvg } from "../src/svg.ts";

// 1. 统计数学单测：20 包样本 + 丢包 + 21 阶分位数
{
  const rtts = [65.1, 65.4, 65.6, 65.9, 66.0, 66.1, 66.2, 66.2, 66.4, 66.5, 66.7, 66.8, 67.0, 67.1, 67.5, 68.0, 72.0, 95.0];
  const b = buildBucketFromRtts(1797600000, rtts, 20, 2);
  assert.equal(b.pings, 20);
  assert.equal(b.loss, 2);
  assert.equal(b.loss_pct, 10);
  assert.equal(b.q?.length, 21);
  assert.equal(b.q?.[0], 65.1);
  assert.equal(b.q?.[20], 95.0);
  assert.ok(b.median !== null && b.median >= 66.2 && b.median <= 66.8);
  assert.ok(b.stddev !== null && b.stddev > 5);
}

// 2. 全丢包样本处理
{
  const b = buildBucketFromRtts(1797600060, [], 20, 20);
  assert.equal(b.pings, 20);
  assert.equal(b.loss, 20);
  assert.equal(b.loss_pct, 100);
  assert.equal(b.median, null);
  assert.equal(b.q, null);
}

// 3. 多桶合并保留尾部尖峰与总丢包率
{
  const c1 = buildBucketFromRtts(1797600000, Array(20).fill(66), 20, 0);
  const c2 = buildBucketFromRtts(1797600060, [...Array(18).fill(66), 140], 20, 1);
  const m = mergeBuckets(1797600000, [c1, c2]);
  assert.equal(m.pings, 40);
  assert.equal(m.loss, 1);
  assert.equal(m.loss_pct, 2.5);
  assert.equal(m.q?.[20], 140);
}

// 4. SmokeStore 4 级 RRA 写入、滚存、重启重读与 400 天裁剪验证
{
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "komari-sp-test-"));
  try {
    const store = new SmokeStore(tmpDir);
    const t = store.upsertTarget({
      name: "AWS SG IPv6",
      group: "新加坡线路",
      host: "2406:da18:b16:8a00:5e53:95f8:1681:5177",
      probe_type: "icmp6",
      step_sec: 60,
      pings: 20,
      node_uuids: ["node-router"],
    });
    assert.equal(t.probe_type, "icmp6");
    assert.equal(store.getTargets().length, 1);

    // 写入 120 分钟跨度（2 小时）验证 1m -> 5m -> 30m -> 2h 自动滚存
    const nowMin = Math.floor(Date.now() / 60000) * 60;
    for (let i = 119; i >= 0; i--) {
      const ts = nowMin - i * 60;
      const b = buildBucketFromRtts(ts, Array.from({ length: 20 }, (_, k) => 65 + k * 0.4), 20, 0);
      store.ingestBucket(t.id, "node-router", b, i === 0);
    }

    // 模拟重启后从磁盘重新加载
    const store2 = new SmokeStore(tmpDir);
    const q3h = store2.queryRange(t.id, "node-router", "3h", nowMin);
    const q30h = store2.queryRange(t.id, "node-router", "30h", nowMin);
    const q10d = store2.queryRange(t.id, "node-router", "10d", nowMin);
    const q400d = store2.queryRange(t.id, "node-router", "400d", nowMin);
    assert.equal(q3h.length, 120);
    assert.ok(q30h.length >= 24 && q30h.length <= 26);
    assert.ok(q10d.length >= 4 && q10d.length <= 5);
    assert.ok(q400d.length >= 1 && q400d.length <= 2);

    const legend = computeRangeLegend(q3h);
    assert.equal(legend.points, 120);
    assert.equal(legend.loss_avg, 0);
    assert.ok(legend.median_avg !== null && legend.median_avg > 67);

    const svg = renderSmokeSvg({
      target: t,
      nodeName: "Router-QWRT",
      range: "3h",
      stepSec: 60,
      windowSec: 10800,
      nowSec: nowMin,
      buckets: q3h,
    });
    assert.ok(svg.startsWith("<svg") && svg.includes("github.com/luodaoyi/komari-plugin-smokeping") && svg.includes("<polygon"));
    assert.ok(!svg.includes("2406:da18"), "SVG must not leak target host IP");

    const nt = store.upsertTarget({
      name: "节点互测目标",
      target_mode: "node",
      target_node_uuid: "node-target-1",
      target_ip_version: "ipv6",
      probe_type: "icmp6",
    });
    assert.equal(nt.target_mode, "node");
    assert.equal(nt.target_node_uuid, "node-target-1");
    assert.equal(nt.target_ip_version, "ipv6");
    assert.equal(nt.host, "");

    assert.equal(store2.deleteTarget(t.id, true), true);
    assert.equal(store2.deleteTarget(nt.id, true), true);
    assert.equal(store2.getTargets().length, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

console.log("ALL_SMOKEPING_PLUGIN_TESTS_PASSED");
