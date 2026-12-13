# RENDER HANDOFF — 《深海少女》PV v7.2 (1080p60) 断点续渲交接指南

> **给接手本仓库的 AI / 开发者**：  
> 本工程已完成全部视觉审核（Pass 7.2）与分片断点配置，并**已经完成前 6 个 60fps 分片**。请**直接续渲剩余分片并封装最终成片**，不要重新设计或改动任何画面代码。

---

## 1. 严格禁止事项（Strict No-Visual-Edit Rule）

1. **禁止修改任何视觉、排版、时间轴或着色器代码**：`stage/`、`data/`、`assets/art/`、`assets/fonts/`、`assets/blender/` 与 `sources/music/` 均已终审定稿，标准全景参考见 `review/pass7_opus_contact.png`。
2. **禁止覆盖或修改 `output/shards_v72_60fps/shards_meta.json`**，以及已通过校验的 `shard_000.h264` – `shard_005.h264`。
3. 如非必要加速调优（仅限下文“硬件 GPU 加速选项”），不要更改编码参数与帧率。

---

## 2. 目标成片规格（Target Output Specs）

| 参数项 | 目标值 |
| :--- | :--- |
| 分辨率 | `1920 × 1080` |
| 帧率 | **`60 fps`**（`r_frame_rate = 60/1`, `avg_frame_rate = 60/1`） |
| 总帧数 / 时长 | **`13,079` 帧** / **`217.9889s`** |
| 视频编码 | H.264 High Profile Level 4.2 (`avc1.64002a`)，`16 Mbps` |
| 音频编码 | `48,000 Hz` Stereo AAC，`256 kbps`（源自 `sources/music/shinkai_norm.wav`） |
| 成片输出路径 | `output/shinkai_shoujo_pv_v72_1080p60.mp4` |

---

## 3. 当前断点状态（Checkpoint Status）

分片目录 `output/shards_v72_60fps/` 共划分为 **54 个分片**（`#0`–`#53`，索引与精确帧范围记录在 `output/shards_v72_60fps/shards_meta.json` 中）：

- **已完成并经 `ffprobe` 校验通过（共 6 / 54 片，1,458 / 13,079 帧，11.15%）**：
  - `shard_000.h264`（帧 `0..243`，`243 packets`）
  - `shard_001.h264`（帧 `243..486`，`243 packets`）
  - `shard_002.h264`（帧 `486..729`，`243 packets`）
  - `shard_003.h264`（帧 `729..972`，`243 packets`）
  - `shard_004.h264`（帧 `972..1215`，`243 packets`）
  - `shard_005.h264`（帧 `1215..1458`，`243 packets`）
- **待续渲分片**：**`#6`–`#53`**（共 48 个分片，剩余 `11,621` 帧：`1458..13079`）。

---

## 4. 环境部署（Environment Setup）

### A. Linux / Ubuntu (22.04 / 24.04)

> **关键依赖**：中文字幕强制使用 `Noto Serif CJK SC`，**务必安装 `fonts-noto-cjk`**，否则字幕字体将回退为系统默认无衬线体。

```bash
sudo apt-get update
sudo apt-get install -y ffmpeg fonts-noto-cjk

# 确认中文字体已就绪
fc-list : family file | grep -i "Noto Serif CJK"

# 安装 Python 依赖与 Playwright Chromium
pip install -r requirements.txt
python3 -m playwright install chromium
python3 -m playwright install-deps chromium
```

### B. macOS / 本地桌面环境与硬件 GPU 加速（强烈推荐）

如果在**多核工作站**或**带物理 GPU（NVIDIA / Apple Silicon / Metal / Vulkan）的机器**上运行：

1. 安装 `ffmpeg`（如 `brew install ffmpeg`）、Noto Serif CJK 字体，以及 `pip install -r requirements.txt && python3 -m playwright install chromium`。
2. **CPU 多核调整 `--workers`**：`--workers` 参数控制同时启动的 Chromium 编码进程数，一般可设为 `物理 CPU 核心数`（或核心数的 `1.0x–1.5x`，如 8 核可设 `--workers 6` 或 `--workers 8`，确保每进程约预留 600MB–900MB 内存）。
3. **启用硬件 GPU WebGL2 加速（可选，提速 5x–15x）**：  
   `scripts/render_pv.py` 中的 `CHROMIUM_ARGS` 默认启用纯 CPU 软件渲染 SwiftShader（便于无显卡云容器复现）。在有显卡的机器上可先保留脚本做 1 段小切片实测；若需启用硬件 GPU，可在测试无误的前提下从 `CHROMIUM_ARGS` 中移除 `--use-gl=angle`、`--use-angle=swiftshader`、`--enable-unsafe-swiftshader`（或在桌面 macOS/Linux 上保留默认系统 GPU 后端），并**务必先用 `--mode clip` 试跑 1.5 秒并目视核验 WebGL2 后处理与色彩一致**后再全量跑：
   ```bash
   python3 scripts/render_pv.py --mode clip --clip-start 45.0 --clip-end 46.5 --fps 60 --bitrate 16000000 --out /tmp/gpu_parity_test.mp4
   ```

---

## 5. 续渲与封装命令（Copy-Paste Commands）

> 务必在仓库根目录运行所有命令；务必始终保留 `--skip-existing`，这样程序会自动跳过已完成校验的 `#0–#5`（或中途已完成的分片），仅计算缺失部分。

### 方式一：单条命令全自动续渲全部剩余分片（无单条命令超时限制环境适用）

根据您的机器核心数设置 `--workers`（如 `4`、`6` 或 `8`）：

```bash
python3 scripts/render_pv.py \
  --mode shards \
  --shard-dir output/shards_v72_60fps \
  --total-shards 54 \
  --shards 0-53 \
  --workers 4 \
  --fps 60 \
  --bitrate 16000000 \
  --skip-existing
```

### 方式二：分批安全接力续渲（如环境存在 5–10 分钟单条命令超时限制）

每次只运行一小批（如 3–6 片，依据速度调整每批片数），利用 `--skip-existing` 断点续接：

```bash
# 示例按每批 3 片接力（也可调整为 6-11, 12-17 等）
for batch in 6-8 9-11 12-14 15-17 18-20 21-23 24-26 27-29 30-32 33-35 36-38 39-41 42-44 45-47 48-50 51-53; do
  python3 scripts/render_pv.py \
    --mode shards \
    --shard-dir output/shards_v72_60fps \
    --total-shards 54 \
    --shards "$batch" \
    --workers 3 \
    --fps 60 \
    --bitrate 16000000 \
    --skip-existing
done
```

*(若上一段中途超时，未完成的 `.h264.tmp` 会在下次启动同一分片时被自动清除，已落盘的 `.h264` 会被自动跳过。)*

### 最终无缝封装（54 个 `.h264` 分片全部生成后执行）

首先确认 `shard_000.h264` 到 `shard_053.h264` 共 **54 个文件**全部存在且非空，随后执行无重编码流合并与 `256k` AAC 混流：

```bash
ls -1 output/shards_v72_60fps/shard_*.h264 | wc -l  # 必须输出 54

python3 scripts/render_pv.py \
  --mode assemble \
  --shard-dir output/shards_v72_60fps \
  --out output/shinkai_shoujo_pv_v72_1080p60.mp4 \
  --total-shards 54 \
  --fps 60
```

---

## 6. 封装后必做核验（Post-Assembly Verification）

成片生成在 `output/shinkai_shoujo_pv_v72_1080p60.mp4` 后，请运行以下三条核验命令并人工目视抽检：

```bash
# 1. ffprobe 流与音画时长核验
ffprobe -v error -show_format -show_streams \
  output/shinkai_shoujo_pv_v72_1080p60.mp4
# 核对要素：
# - video: codec_name=h264, width=1920, height=1080, r_frame_rate=60/1, avg_frame_rate=60/1, nb_frames=13079
# - audio: codec_name=aac, sample_rate=48000, channels=2, bit_rate≈256000
# - duration ≈ 217.99s（音画差应在 ±0.15s 内）

# 2. 全片 24 帧抽取缩略检查表（确认无黑帧、无花屏、无音画截断）
ffmpeg -y -v error -i output/shinkai_shoujo_pv_v72_1080p60.mp4 \
  -vf "fps=1/9,scale=480:-1,tile=4x6" \
  review/final_v72_60fps_qa_sheet.jpg

# 3. 抽取 S48（187.80s 平行四边形）与 S50（193.50s 日光手部画框）精确验证帧
ffmpeg -y -v error -ss 187.80 -i output/shinkai_shoujo_pv_v72_1080p60.mp4 -vframes 1 /tmp/qa_s48.png
ffmpeg -y -v error -ss 193.50 -i output/shinkai_shoujo_pv_v72_1080p60.mp4 -vframes 1 /tmp/qa_s50.png
```

全部核验通过后，即可将 `output/shinkai_shoujo_pv_v72_1080p60.mp4` 交付用户或上传至 GitHub Releases。
