#!/usr/bin/env python3
"""Deterministic 1920x1080 @ 60fps Playwright + WebCodecs H.264 PV renderer."""

import argparse
import functools
import http.server
import json
import math
import multiprocessing as mp
import socketserver
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SECTIONS_JSON = ROOT / "data" / "sections.json"
TEXTALIVE_JSON = ROOT / "data" / "textalive_shinkai.json"

CHROMIUM_ARGS = [
    "--headless=new",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-webgl",
    "--enable-unsafe-swiftshader",
    "--disable-accelerated-2d-canvas",
    "--ignore-gpu-blocklist",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu-sandbox",
    "--autoplay-policy=no-user-gesture-required",
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class ThreadedHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


def start_local_server() -> tuple[ThreadedHTTPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = ThreadedHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    return server, port


def make_contact_sheet(images: list[tuple[str, Path]], out_path: Path, cols: int = 4, thumb_w: int = 480, thumb_h: int = 270) -> None:
    rows = math.ceil(len(images) / cols)
    sheet = Image.new("RGB", (cols * thumb_w, rows * thumb_h), (4, 10, 22))
    draw = ImageDraw.Draw(sheet)
    for idx, (label, img_path) in enumerate(images):
        r, c = divmod(idx, cols)
        im = Image.open(img_path).convert("RGB").resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        x0, y0 = c * thumb_w, r * thumb_h
        sheet.paste(im, (x0, y0))
        # Subtle bottom pill on contact sheet only (never in video) for visual QA reference
        draw.rectangle([x0 + 6, y0 + 6, x0 + 6 + len(label) * 7 + 10, y0 + 24], fill=(2, 8, 18))
        draw.text((x0 + 11, y0 + 9), label, fill=(210, 245, 255))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, format="PNG", optimize=True)


def render_stills_mode(port: int, review_dir: Path, sheet_path: Path, cover_path: Path | None) -> None:
    sections = json.loads(SECTIONS_JSON.read_text(encoding="utf-8"))
    review_dir.mkdir(parents=True, exist_ok=True)

    pinned_t = {
        1: 0.65,
        2: 6.10,
        9: 38.60,
        10: 41.50,
        11: 43.05,
        12: 46.50,
        13: 48.90,
        14: 52.50,
        16: 59.80,
        20: 89.40,
        21: 92.05,
        22: 95.20,
        24: 101.80,
        29: 116.50,
        30: 118.80,
        31: 123.40,
        32: 128.10,
        38: 155.20,
        40: 160.38,
        41: 162.40,
        42: 166.80,
        43: 169.60,
        44: 170.66,
        45: 174.45,
        46: 181.20,
        48: 187.80,
        50: 193.50,
        51: 199.50,
        52: 208.50,
        53: 214.20,
    }

    sample_points = []
    for s in sections:
        sid = s["id"]
        st, en = float(s["start"]), float(s["end"])
        t_pick = pinned_t[sid] if sid in pinned_t else round(st + min((en - st) * 0.58, 3.2), 3)
        sample_points.append((f"S{sid:02d} {t_pick:.2f}s", t_pick))

    saved: list[tuple[str, Path]] = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROMIUM_ARGS)
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        page.goto(f"http://127.0.0.1:{port}/stage/pv_stage.html", wait_until="domcontentloaded")
        page.wait_for_function("window.__STAGE_READY__ === true", timeout=60_000)

        for idx, (label, t_s) in enumerate(sample_points):
            page.evaluate(f"async () => {{ await window.renderFrame({t_s:.4f}); }}")
            out_png = review_dir / f"shot_{idx+1:02d}_{t_s:06.2f}s.png"
            page.screenshot(path=str(out_png), type="png")
            saved.append((label, out_png))
            print(f"Still {idx+1:02d}/{len(sample_points)}: {out_png.name}", flush=True)

        if cover_path:
            cover_path.parent.mkdir(parents=True, exist_ok=True)
            # Hero thumbnail: Final Chorus Dawn Miku + "深海少女" crest cleanly in frame
            page.evaluate("async () => { await window.renderFrame(174.45); }")
            page.screenshot(path=str(cover_path), type="png")
            print(f"Saved cover thumbnail -> {cover_path}", flush=True)

        browser.close()

    make_contact_sheet(saved, sheet_path, cols=6, thumb_w=320, thumb_h=180)
    print(f"Saved 6x9 contact sheet -> {sheet_path}", flush=True)


def render_sequence_mode(port: int, start_t: float, step_s: float, count: int, out_sheet: Path, out_dir: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    saved: list[tuple[str, Path]] = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROMIUM_ARGS)
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        page.goto(f"http://127.0.0.1:{port}/stage/pv_stage.html", wait_until="domcontentloaded")
        page.wait_for_function("window.__STAGE_READY__ === true", timeout=60_000)

        for i in range(count):
            t_s = start_t + i * step_s
            page.evaluate(f"async () => {{ await window.renderFrame({t_s:.4f}); }}")
            fp = out_dir / f"seq_{i:02d}_{t_s:06.2f}s.png"
            page.screenshot(path=str(fp), type="png")
            saved.append((f"f{i:02d} {t_s:.2f}s", fp))

        browser.close()

    make_contact_sheet(saved, out_sheet, cols=4, thumb_w=480, thumb_h=270)
    print(f"Saved {count}-frame sequence sheet ({start_t:.2f}s step {step_s:.2f}s) -> {out_sheet}", flush=True)


def worker_encode_shard(args: tuple) -> tuple[int, int, str]:
    worker_id, port, start_frame, end_frame, fps, shard_h264, bitrate = args
    n_frames = end_frame - start_frame
    out_path = Path(shard_h264)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROMIUM_ARGS)
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        page.goto(f"http://127.0.0.1:{port}/stage/pv_stage.html", wait_until="domcontentloaded")
        page.wait_for_function("window.__STAGE_READY__ === true", timeout=90_000)

        # Configure streaming WebCodecs Annex-B encoder inside page
        page.evaluate(
            f"""async () => {{
                window.__CHUNKS__ = [];
                window.__ENC_ERR__ = null;
                window.__ENCODER__ = new VideoEncoder({{
                    output: (chunk) => {{
                        const buf = new Uint8Array(chunk.byteLength);
                        chunk.copyTo(buf);
                        window.__CHUNKS__.push(buf);
                    }},
                    error: (e) => {{
                        window.__ENC_ERR__ = String(e);
                    }}
                }});
                await window.__ENCODER__.configure({{
                    codec: "avc1.64002a",
                    width: 1920,
                    height: 1080,
                    bitrate: {bitrate},
                    framerate: {fps},
                    avc: {{ format: "annexb" }},
                    latencyMode: "realtime"
                }});
            }}"""
        )

        # Exposed binary collector pulls encoded chunks cleanly in batches without inflating browser memory
        batch_size = 90
        with open(out_path, "wb") as fout:
            for b0 in range(start_frame, end_frame, batch_size):
                b1 = min(end_frame, b0 + batch_size)
                hex_or_bytes = page.evaluate(
                    f"""async ([f0, f1, baseStart, fps]) => {{
                        const glCanvas = document.getElementById("gl-canvas");
                        const enc = window.__ENCODER__;
                        for (let f = f0; f < f1; f++) {{
                            const t = f / fps;
                            await window.renderFrame(t);
                            const rel = f - baseStart;
                            const tsUs = Math.round((rel * 1000000) / fps);
                            const durUs = Math.round(1000000 / fps);
                            const vf = new VideoFrame(glCanvas, {{ timestamp: tsUs, duration: durUs }});
                            enc.encode(vf, {{ keyFrame: (rel % fps === 0) }});
                            vf.close();
                            while (enc.encodeQueueSize > 12) {{
                                await new Promise((r) => setTimeout(r, 4));
                            }}
                        }}
                        if (f1 >= {end_frame}) {{
                            await enc.flush();
                        }}
                        const chunks = window.__CHUNKS__.splice(0, window.__CHUNKS__.length);
                        let total = 0;
                        for (const c of chunks) total += c.byteLength;
                        const merged = new Uint8Array(total);
                        let off = 0;
                        for (const c of chunks) {{
                            merged.set(c, off);
                            off += c.byteLength;
                        }}
                        // Convert fast via base64 in chunks
                        let bin = "";
                        const step = 32768;
                        for (let i = 0; i < merged.length; i += step) {{
                            bin += String.fromCharCode.apply(null, merged.subarray(i, i + step));
                        }}
                        return {{ err: window.__ENC_ERR__, b64: btoa(bin) }};
                    }}""",
                    [b0, b1, start_frame, fps],
                )
                if hex_or_bytes["err"]:
                    raise RuntimeError(f"Worker {worker_id} WebCodecs error: {hex_or_bytes['err']}")
                import base64
                if hex_or_bytes["b64"]:
                    fout.write(base64.b64decode(hex_or_bytes["b64"]))

                done = b1 - start_frame
                if done % 300 == 0 or b1 == end_frame:
                    print(f"  [worker {worker_id}] encoded {done}/{n_frames} frames ({b1}/{end_frame})", flush=True)

            page.evaluate("async () => { await window.__ENCODER__.close(); }")
        browser.close()
    return worker_id, n_frames, str(out_path)


def compute_shard_bounds(total_frames: int, total_shards: int) -> list[tuple[int, int, int]]:
    total_shards = max(1, min(total_shards, total_frames))
    chunk = math.ceil(total_frames / total_shards)
    bounds: list[tuple[int, int, int]] = []
    for w in range(total_shards):
        f0 = w * chunk
        f1 = min(total_frames, (w + 1) * chunk)
        if f0 < f1:
            bounds.append((w, f0, f1))
    return bounds


def parse_shard_spec(spec: str | None, total_shards: int) -> list[int]:
    if not spec:
        return list(range(total_shards))
    out: list[int] = []
    for part in spec.split(","):
        part = part.strip()
        if not part:
            continue
        if "-" in part:
            a, b = part.split("-", 1)
            for idx in range(int(a), int(b) + 1):
                if idx not in out:
                    out.append(idx)
        else:
            idx = int(part)
            if idx not in out:
                out.append(idx)
    return out


def mux_h264_shards_to_mp4(
    shard_items: list[tuple[int, int, int, Path]],
    audio_path: Path,
    out_mp4: Path,
    fps: int,
    tmp_dir: Path,
    t_start: float,
    total_frames: int,
) -> None:
    pts_step = 90000 // fps
    assert 90000 % fps == 0, f"fps={fps} must divide 90000 cleanly for exact setts PTS stepping"

    shard_mp4s: list[Path] = []
    for idx, f0, f1, raw_h264 in shard_items:
        if not raw_h264.exists() or raw_h264.stat().st_size == 0:
            raise FileNotFoundError(f"Missing or empty H.264 shard: {raw_h264}")
        smp4 = tmp_dir / f"shard_{idx:03d}.mp4"
        bsf = f"setts=time_base=1/90000:pts=N*{pts_step}:dts=N*{pts_step}:duration={pts_step}"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-fflags",
                "+genpts",
                "-r",
                str(fps),
                "-f",
                "h264",
                "-i",
                str(raw_h264),
                "-c:v",
                "copy",
                "-bsf:v",
                bsf,
                str(smp4),
            ],
            check=True,
        )
        probe = subprocess.run(
            [
                "ffprobe",
                "-v",
                "error",
                "-select_streams",
                "v:0",
                "-count_packets",
                "-show_entries",
                "stream=nb_read_packets",
                "-of",
                "csv=p=0",
                str(smp4),
            ],
            capture_output=True,
            text=True,
            check=True,
        )
        got_packets = int(probe.stdout.strip())
        expected = f1 - f0
        if got_packets != expected:
            raise RuntimeError(f"Shard {idx:03d} packet count mismatch: expected {expected}, got {got_packets}")
        shard_mp4s.append(smp4)

    concat_txt = tmp_dir / "concat.txt"
    concat_txt.write_text("\n".join(f"file '{p}'" for p in shard_mp4s) + "\n", encoding="utf-8")

    video_only = tmp_dir / "video_only.mp4"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_txt),
            "-c",
            "copy",
            "-movflags",
            "+faststart",
            str(video_only),
        ],
        check=True,
    )

    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    mux_cmd = [
        "ffmpeg",
        "-y",
        "-v",
        "error",
        "-i",
        str(video_only),
        "-i",
        str(audio_path),
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-b:a",
        "256k",
        "-ar",
        "48000",
        "-shortest",
        "-movflags",
        "+faststart",
        str(out_mp4),
    ]
    subprocess.run(mux_cmd, check=True)
    total_elapsed = time.monotonic() - t_start
    print(f"DONE: {out_mp4} (total {total_elapsed:.2f}s, effective {total_frames/total_elapsed:.2f} fps)", flush=True)


def render_video_mode(port: int, audio_path: Path, out_mp4: Path, workers: int, fps: int, max_frames: int | None, bitrate: int) -> None:
    ta = json.loads(TEXTALIVE_JSON.read_text(encoding="utf-8"))
    duration_s = float(ta["track"]["duration_s"])
    total_frames = int(round(duration_s * fps))
    if max_frames is not None:
        total_frames = min(total_frames, max_frames)

    shard_bounds = compute_shard_bounds(total_frames, workers)
    actual_workers = len(shard_bounds)

    print(
        f"Starting 1920x1080@{fps}fps WebCodecs render: total_frames={total_frames}, "
        f"shards={actual_workers}, workers={actual_workers}, bitrate={bitrate/1e6:.1f}Mbps",
        flush=True,
    )
    t_start = time.monotonic()

    with tempfile.TemporaryDirectory(prefix="shinkai_shards_") as tmp:
        tmp_dir = Path(tmp)
        jobs = [
            (w, port, f0, f1, fps, str(tmp_dir / f"shard_{w:03d}.h264"), bitrate)
            for w, f0, f1 in shard_bounds
        ]
        if len(jobs) == 1:
            worker_encode_shard(jobs[0])
        else:
            ctx = mp.get_context("spawn")
            with ctx.Pool(processes=len(jobs)) as pool:
                pool.map(worker_encode_shard, jobs)

        enc_elapsed = time.monotonic() - t_start
        render_fps = total_frames / max(0.001, enc_elapsed)
        print(f"Encoded {total_frames} frames in {enc_elapsed:.2f}s -> aggregate render_fps = {render_fps:.2f} fps", flush=True)

        shard_items = [
            (w, f0, f1, tmp_dir / f"shard_{w:03d}.h264")
            for w, f0, f1 in shard_bounds
        ]
        mux_h264_shards_to_mp4(shard_items, audio_path, out_mp4, fps, tmp_dir, t_start, total_frames)


def render_shards_mode(
    port: int,
    shard_dir: Path,
    total_shards: int,
    shard_spec: str | None,
    workers: int,
    fps: int,
    max_frames: int | None,
    bitrate: int,
    skip_existing: bool,
) -> None:
    ta = json.loads(TEXTALIVE_JSON.read_text(encoding="utf-8"))
    duration_s = float(ta["track"]["duration_s"])
    total_frames = int(round(duration_s * fps))
    if max_frames is not None:
        total_frames = min(total_frames, max_frames)

    shard_dir.mkdir(parents=True, exist_ok=True)
    meta_path = shard_dir / "shards_meta.json"
    loaded_meta = None
    if skip_existing and meta_path.exists():
        candidate = json.loads(meta_path.read_text(encoding="utf-8"))
        if int(candidate.get("fps", -1)) == fps and int(candidate.get("total_frames", -1)) == total_frames:
            loaded_meta = candidate
            all_bounds = [(int(s["idx"]), int(s["start"]), int(s["end"])) for s in candidate["shards"]]
    if loaded_meta is None:
        all_bounds = compute_shard_bounds(total_frames, total_shards)
        meta = {
            "fps": fps,
            "duration_s": duration_s,
            "total_frames": total_frames,
            "total_shards": len(all_bounds),
            "bitrate": bitrate,
            "shards": [{"idx": idx, "start": f0, "end": f1, "frames": f1 - f0} for idx, f0, f1 in all_bounds],
        }
        meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")

    selected = set(parse_shard_spec(shard_spec, len(all_bounds)))
    jobs = []
    tmp_targets: list[tuple[Path, Path]] = []
    for idx, f0, f1 in all_bounds:
        if idx not in selected:
            continue
        final_path = shard_dir / f"shard_{idx:03d}.h264"
        if skip_existing and final_path.exists() and final_path.stat().st_size > 0:
            print(f"Skipping existing shard {idx:03d} ({f0}..{f1})", flush=True)
            continue
        tmp_path = shard_dir / f"shard_{idx:03d}.h264.tmp"
        if tmp_path.exists():
            tmp_path.unlink()
        jobs.append((idx, port, f0, f1, fps, str(tmp_path), bitrate))
        tmp_targets.append((tmp_path, final_path))

    if not jobs:
        print("No shards selected/remaining to render.", flush=True)
        return

    batch_frames = sum(j[3] - j[2] for j in jobs)
    print(
        f"Rendering {len(jobs)} shard(s) ({batch_frames} frames @ 1920x1080/{fps}fps, workers={workers}): "
        + ", ".join(f"#{j[0]}[{j[2]}..{j[3]})" for j in jobs),
        flush=True,
    )
    t_start = time.monotonic()
    if len(jobs) == 1 or workers <= 1:
        for job in jobs:
            worker_encode_shard(job)
    else:
        ctx = mp.get_context("spawn")
        with ctx.Pool(processes=min(workers, len(jobs))) as pool:
            pool.map(worker_encode_shard, jobs)

    for tmp_path, final_path in tmp_targets:
        if not tmp_path.exists() or tmp_path.stat().st_size == 0:
            raise RuntimeError(f"Shard encode did not produce output: {tmp_path}")
        tmp_path.replace(final_path)

    elapsed = time.monotonic() - t_start
    print(f"Batch complete: {len(jobs)} shard(s), {batch_frames} frames in {elapsed:.2f}s ({batch_frames/elapsed:.2f} fps)", flush=True)


def assemble_shards_mode(shard_dir: Path, audio_path: Path, out_mp4: Path, total_shards: int, fps: int, max_frames: int | None) -> None:
    meta_path = shard_dir / "shards_meta.json"
    if meta_path.exists():
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        fps = int(meta["fps"])
        total_frames = int(meta["total_frames"])
        all_bounds = [(int(s["idx"]), int(s["start"]), int(s["end"])) for s in meta["shards"]]
    else:
        ta = json.loads(TEXTALIVE_JSON.read_text(encoding="utf-8"))
        duration_s = float(ta["track"]["duration_s"])
        total_frames = int(round(duration_s * fps))
        if max_frames is not None:
            total_frames = min(total_frames, max_frames)
        all_bounds = compute_shard_bounds(total_frames, total_shards)

    shard_items = [
        (idx, f0, f1, shard_dir / f"shard_{idx:03d}.h264")
        for idx, f0, f1 in all_bounds
    ]
    print(f"Assembling {len(shard_items)} shards ({total_frames} frames @ {fps}fps) -> {out_mp4}", flush=True)
    t_start = time.monotonic()
    with tempfile.TemporaryDirectory(prefix="shinkai_assemble_") as tmp:
        mux_h264_shards_to_mp4(shard_items, audio_path, out_mp4, fps, Path(tmp), t_start, total_frames)


def render_clip_mode(port: int, clip_start: float, clip_end: float, audio_path: Path, out_mp4: Path, fps: int, bitrate: int) -> None:
    f0 = int(round(clip_start * fps))
    f1 = int(round(clip_end * fps))
    if f1 <= f0:
        raise ValueError(f"Invalid clip range: {clip_start}..{clip_end} ({f0}..{f1})")
    actual_start = f0 / fps
    actual_dur = (f1 - f0) / fps
    pts_step = 90000 // fps
    assert 90000 % fps == 0, f"fps={fps} must divide 90000 cleanly"

    print(
        f"Rendering synced motion clip {actual_start:.2f}s..{actual_start + actual_dur:.2f}s "
        f"({f1 - f0} frames @ 1920x1080/{fps}fps, bitrate={bitrate/1e6:.1f}Mbps) -> {out_mp4}",
        flush=True,
    )
    t_start = time.monotonic()
    with tempfile.TemporaryDirectory(prefix="shinkai_clip_") as tmp:
        tmp_dir = Path(tmp)
        raw_h264 = tmp_dir / "clip.h264"
        worker_encode_shard((0, port, f0, f1, fps, str(raw_h264), bitrate))
        if not raw_h264.exists() or raw_h264.stat().st_size == 0:
            raise RuntimeError("Clip WebCodecs encode produced empty H.264 stream")

        video_only = tmp_dir / "clip_video.mp4"
        bsf = f"setts=time_base=1/90000:pts=N*{pts_step}:dts=N*{pts_step}:duration={pts_step}"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-fflags",
                "+genpts",
                "-r",
                str(fps),
                "-f",
                "h264",
                "-i",
                str(raw_h264),
                "-c:v",
                "copy",
                "-bsf:v",
                bsf,
                "-movflags",
                "+faststart",
                str(video_only),
            ],
            check=True,
        )

        out_mp4.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                str(video_only),
                "-ss",
                f"{actual_start:.6f}",
                "-t",
                f"{actual_dur:.6f}",
                "-i",
                str(audio_path),
                "-c:v",
                "copy",
                "-c:a",
                "aac",
                "-b:a",
                "256k",
                "-ar",
                "48000",
                "-shortest",
                "-movflags",
                "+faststart",
                str(out_mp4),
            ],
            check=True,
        )
    elapsed = time.monotonic() - t_start
    print(f"DONE clip: {out_mp4} ({f1 - f0} frames in {elapsed:.2f}s, effective {(f1 - f0)/elapsed:.2f} fps)", flush=True)


def main() -> int:
    parser = argparse.ArgumentParser(description="Render Shinkai Shoujo 1080p60 PV")
    parser.add_argument("--mode", choices=["stills", "sequence", "clip", "video", "shards", "assemble"], required=True)
    parser.add_argument("--review-dir", type=Path, default=ROOT / "review" / "pass1_stills")
    parser.add_argument("--sheet", type=Path, default=ROOT / "review" / "pass1_contact.png")
    parser.add_argument("--cover", type=Path, default=None)
    parser.add_argument("--seq-start", type=float, default=43.35)
    parser.add_argument("--seq-step", type=float, default=0.15)
    parser.add_argument("--seq-count", type=int, default=12)
    parser.add_argument("--clip-start", type=float, default=40.5)
    parser.add_argument("--clip-end", type=float, default=48.0)
    parser.add_argument("--audio", type=Path, default=ROOT / "sources" / "music" / "shinkai_norm.wav")
    parser.add_argument("--out", type=Path, default=ROOT / "output" / "shinkai_shoujo_pv_1080p60.mp4")
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--fps", type=int, default=60)
    parser.add_argument("--max-frames", type=int, default=None)
    parser.add_argument("--bitrate", type=int, default=18_000_000)
    parser.add_argument("--shard-dir", type=Path, default=ROOT / "output" / "shards")
    parser.add_argument("--total-shards", type=int, default=10)
    parser.add_argument("--shards", type=str, default=None)
    parser.add_argument("--skip-existing", action="store_true")
    args = parser.parse_args()

    if args.mode == "assemble":
        assemble_shards_mode(args.shard_dir, args.audio, args.out, args.total_shards, args.fps, args.max_frames)
        return 0

    server, port = start_local_server()
    try:
        if args.mode == "stills":
            render_stills_mode(port, args.review_dir, args.sheet, args.cover)
        elif args.mode == "sequence":
            render_sequence_mode(port, args.seq_start, args.seq_step, args.seq_count, args.sheet, args.review_dir)
        elif args.mode == "clip":
            render_clip_mode(port, args.clip_start, args.clip_end, args.audio, args.out, args.fps, args.bitrate)
        elif args.mode == "shards":
            render_shards_mode(
                port,
                args.shard_dir,
                args.total_shards,
                args.shards,
                args.workers,
                args.fps,
                args.max_frames,
                args.bitrate,
                args.skip_existing,
            )
        else:
            render_video_mode(port, args.audio, args.out, args.workers, args.fps, args.max_frames, args.bitrate)
    finally:
        server.shutdown()
    return 0


if __name__ == "__main__":
    sys.exit(main())
