# 《深海少女》PV v7.2 — 原生 1080p60 渲染工程仓库

本仓库为《深海少女（Shinkai Shoujo）》v7.2 终审定稿版 MV 渲染工程的**独立可运行纯净仓库**（对齐 B 站 Opus 5.6 视觉质感与 AE 动态模糊排印），已附带完整舞台代码、AI 插画底图、Blender 3D 序列帧、无损主音轨，以及已渲好的前 6 个 60fps 断点分片。

- **全景 53 镜视觉终审基准**：[`review/pass7_opus_contact.png`](review/pass7_opus_contact.png)
- **成片封面预览**：[`output/cover_thumbnail.png`](output/cover_thumbnail.png)
- **完整续渲与封装交接说明书（AI / 人类接手直接看这里）**：👉 **[`RENDER_HANDOFF.md`](RENDER_HANDOFF.md)**

---

## 快速接力续渲（TL;DR）

> 详细依赖安装（如 `fonts-noto-cjk`、`ffmpeg`、`playwright`）与分片验收命令请先阅读 **[`RENDER_HANDOFF.md`](RENDER_HANDOFF.md)**。

```bash
# 1. 安装依赖（Ubuntu 示例）
sudo apt-get update && sudo apt-get install -y ffmpeg fonts-noto-cjk
pip install -r requirements.txt && python3 -m playwright install chromium

# 2. 从断点 #6 继续渲染剩余 1080p60 分片（#0–#5 已就绪，总计 54 片 / 13,079 帧）
python3 scripts/render_pv.py \
  --mode shards \
  --shard-dir output/shards_v72_60fps \
  --total-shards 54 \
  --shards 0-53 \
  --workers 4 \
  --fps 60 \
  --bitrate 16000000 \
  --skip-existing

# 3. 54 片全部完成后无缝封装 1080p60 正式 MP4
python3 scripts/render_pv.py \
  --mode assemble \
  --shard-dir output/shards_v72_60fps \
  --out output/shinkai_shoujo_pv_v72_1080p60.mp4 \
  --total-shards 54 \
  --fps 60
```
