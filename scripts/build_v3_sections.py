#!/usr/bin/env python3
"""Build 53-shot v6 Opus-aligned storyboard (data/sections.json):
- 6 unified Opus visual modes:
  editorial_full, editorial_frame, editorial_diptych,
  opus_geo_burst, blender_clean, opus_paper_grid
- 0% lineart, 0% template portals/equalizers/bokeh/rainbow split/tilted mosaic
- Guaranteed 1.0x native playback on all Blender 3D clips (b01..b06).
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "data" / "sections.json"

CLIP_DURS = {
    "b01": 4.50,
    "b02": 4.50,
    "b03": 4.50,
    "b04": 4.00,
    "b05": 4.00,
    "b06": 5.00,
}

VALID_MODES = {
    "editorial_full",
    "editorial_frame",
    "opus_geo_burst",
    "blender_clean",
    "opus_paper_grid",
}

SECTIONS = [
    {"id": 1,  "type": "editorial_full",    "art": 1,  "cam": "snap_dolly_in",    "fx": 0.62, "fy": 0.45, "textSide": "left",  "compassSide": "right", "trans": "iris_open",     "grade": "abyss",        "lens": False,  "chorus": False, "start": 0.00,   "end": 4.60,     "label": "Abyss Sink Hook"},
    {"id": 2,  "type": "editorial_frame",   "clip": "b01", "clip_start": 0.00,    "clip_end": 3.25,          "paperFrame": False, "textSide": "left",  "compassSide": "right", "trans": "whip_down",     "grade": "abyss",        "lens": False, "chorus": False, "start": 4.60,   "end": 7.85,     "label": "Sunken Frame Push"},
    {"id": 3,  "type": "editorial_full",    "art": 13, "cam": "dolly_out_settle", "fx": 0.56, "fy": 0.50, "textSide": "left",  "compassSide": "right", "trans": "hard_beat_cut", "grade": "abyss",        "lens": False, "chorus": False, "start": 7.85,   "end": 12.20,    "label": "Birdseye Trench"},
    {"id": 4,  "type": "blender_clean",     "clip": "b05", "clip_start": 0.00,    "clip_end": 2.98,          "textSide": "left",  "trans": "shutter_wipe",  "grade": "abyss",        "lens": False, "chorus": False, "start": 12.20,  "end": 15.18,    "label": "Moonlit Subsurface Clean"},
    {"id": 5,  "type": "editorial_full",    "art": 2,  "cam": "pan_right_track",  "fx": 0.35, "fy": 0.45, "textSide": "right", "compassSide": "left",  "trans": "whip_right",    "grade": "abyss",        "lens": False, "chorus": False, "start": 15.18,  "end": 22.02,    "label": "Caustic Gaze"},
    {"id": 6,  "type": "editorial_frame",   "art": 3,  "cam": "tilt_ascend",      "fx": 0.38, "fy": 0.48, "paperFrame": False, "textSide": "right", "compassSide": "left",  "trans": "whip_up",       "grade": "abyss",        "lens": False, "chorus": False, "start": 22.02,  "end": 26.20,    "label": "Reaching Beam Frame"},
    {"id": 7,  "type": "editorial_full",    "art": 14, "cam": "snap_dolly_in",    "fx": 0.52, "fy": 0.50, "textSide": "left",  "compassSide": "right", "trans": "hard_beat_cut", "grade": "abyss",        "lens": False, "chorus": False, "start": 26.20,  "end": 29.25,    "label": "Hand Macro"},
    {"id": 8,  "type": "editorial_frame",   "art": 15, "cam": "dolly_out_settle", "fx": 0.50, "fy": 0.48, "paperFrame": True,  "textSide": "left",                         "trans": "iris_open",     "grade": "abyss",        "lens": False, "chorus": False, "start": 29.25,  "end": 36.12,    "label": "Eye Macro Paper Frame"},
    {"id": 9,  "type": "editorial_frame",   "art": 5,  "cam": "pan_left_track",   "fx": 0.65, "fy": 0.46, "paperFrame": False, "textSide": "left",                         "trans": "whip_left",     "grade": "emerald",      "lens": False, "chorus": False, "start": 36.12,  "end": 40.40,    "label": "Counter-Illumination Frame"},
    {"id": 10, "type": "editorial_full",    "art": 5,  "cam": "snap_dolly_in",    "fx": 0.68, "fy": 0.44, "textSide": "left",  "trans": "shutter_wipe",  "grade": "noir_ice",     "lens": False, "chorus": False, "start": 40.40,  "end": 42.82,    "label": "Liar Noir Push"},
    {"id": 11, "type": "opus_geo_burst",    "subMode": "impact", "art": 5,        "fx": 0.62, "fy": 0.48, "textSide": "left",  "trans": "hard_beat_cut", "grade": "emerald",      "lens": False, "chorus": False, "start": 42.82,  "end": 43.25,    "label": "Pre-Chorus Blade Impact"},
    {"id": 12, "type": "opus_geo_burst",    "subMode": "tunnel", "art": 6,        "fx": 0.62, "fy": 0.48, "textSide": "left",  "trans": "flash_cut",     "grade": "emerald",      "lens": False,  "chorus": True,  "start": 43.25,  "end": 47.75,    "label": "Chorus I Blade Tunnel"},
    {"id": 13, "type": "blender_clean",     "clip": "b03", "clip_start": 0.00,    "clip_end": 2.35,          "textSide": "left",  "trans": "whip_right",    "grade": "emerald",      "lens": False, "chorus": True,  "start": 47.75,  "end": 50.10,    "label": "Chorus I Art Monoliths"},
    {"id": 14, "type": "editorial_full",    "art": 6,  "cam": "dolly_out_settle", "fx": 0.62, "fy": 0.45, "textSide": "left",  "compassSide": "right", "trans": "whip_left",     "grade": "emerald",      "lens": False, "chorus": True,  "start": 50.10,  "end": 54.60,    "label": "Chorus I Emerald Cathedral"},
    {"id": 15, "type": "opus_geo_burst",    "subMode": "orbital", "art": 6,       "fx": 0.60, "fy": 0.48, "textSide": "left",  "trans": "shutter_wipe",  "grade": "emerald",      "lens": False, "chorus": True,  "start": 54.60,  "end": 57.00,    "label": "Chorus I Orbital Rings"},
    {"id": 16, "type": "editorial_frame",   "art": 17, "cam": "dolly_out_settle", "fx": 0.54, "fy": 0.46, "paperFrame": True,  "textSide": "left",  "compassSide": "right", "trans": "whip_up",       "grade": "emerald",      "lens": False,  "chorus": True,  "start": 57.00,  "end": 63.90,    "label": "Cathedral Vista Frame"},
    {"id": 17, "type": "editorial_full",    "art": 18, "cam": "pan_right_track",  "fx": 0.36, "fy": 0.48, "textSide": "right", "compassSide": "left",  "trans": "shutter_wipe",  "grade": "abyss",        "lens": False, "chorus": False, "start": 63.90,  "end": 70.92,    "label": "Profile Knees"},
    {"id": 18, "type": "editorial_full",    "art": 7,  "cam": "tilt_ascend",      "fx": 0.40, "fy": 0.46, "textSide": "right", "compassSide": "left",  "trans": "whip_up",       "grade": "emerald",      "lens": False, "chorus": False, "start": 70.92,  "end": 78.25,    "label": "Radiant Swimmer"},
    {"id": 19, "type": "editorial_full",    "art": 19, "cam": "snap_dolly_in",    "fx": 0.62, "fy": 0.46, "textSide": "left",  "compassSide": "right", "trans": "whip_right",    "grade": "emerald",      "lens": False, "chorus": False, "start": 78.25,  "end": 85.25,    "label": "Light Cascade"},
    {"id": 20, "type": "editorial_frame",   "art": 8,  "cam": "pan_left_track",   "fx": 0.56, "fy": 0.48, "paperFrame": True,  "textSide": "left",  "compassSide": "right", "trans": "shutter_wipe",  "grade": "abyss",        "lens": False, "chorus": False, "start": 85.25,  "end": 91.85,    "label": "Cathedral Blush Frame"},
    {"id": 21, "type": "opus_geo_burst",    "subMode": "impact", "art": 9,        "fx": 0.60, "fy": 0.48, "textSide": "left",  "trans": "hard_beat_cut", "grade": "prism_violet", "lens": False, "chorus": False, "start": 91.85,  "end": 92.25,    "label": "Chorus II Blade Impact"},
    {"id": 22, "type": "blender_clean",     "clip": "b03", "clip_start": 0.00,    "clip_end": 4.50,          "textSide": "left",  "trans": "flash_cut",     "grade": "prism_violet", "lens": False,  "chorus": True,  "start": 92.25,  "end": 96.75,    "label": "Chorus II Art Monoliths"},
    {"id": 23, "type": "opus_geo_burst",    "subMode": "tunnel", "art": 9,        "fx": 0.60, "fy": 0.48, "textSide": "left",  "trans": "whip_left",     "grade": "prism_violet", "lens": False, "chorus": True,  "start": 96.75,  "end": 98.85,    "label": "Chorus II Blade Tunnel"},
    {"id": 24, "type": "editorial_full",    "art": 9,  "cam": "snap_dolly_in",    "fx": 0.60, "fy": 0.48, "textSide": "left",  "compassSide": "right", "trans": "whip_right",    "grade": "prism_violet", "lens": False, "chorus": True,  "start": 98.85,  "end": 104.50,   "label": "Chorus II Prism Spiral"},
    {"id": 25, "type": "opus_geo_burst",    "subMode": "orbital", "art": 9,       "fx": 0.62, "fy": 0.46, "textSide": "left",  "trans": "whip_left",     "grade": "prism_violet", "lens": False, "chorus": True,  "start": 104.50, "end": 109.00,   "label": "Chorus II Orbital Rings"},
    {"id": 26, "type": "opus_geo_burst",    "subMode": "impact", "art": 9,        "fx": 0.62, "fy": 0.46, "textSide": "left",  "trans": "hard_beat_cut", "grade": "noir_ice",     "lens": False, "chorus": False, "start": 109.00, "end": 109.60,   "label": "Hadaka Beat Impact"},
    {"id": 27, "type": "blender_clean",     "clip": "b03", "clip_start": 0.00,    "clip_end": 4.50,          "textSide": "left",  "trans": "shutter_wipe",  "grade": "noir_ice",     "lens": False, "chorus": False, "start": 109.60, "end": 114.10,   "label": "Memory Monoliths"},
    {"id": 28, "type": "editorial_full",    "art": 4,  "cam": "snap_dolly_in",    "fx": 0.64, "fy": 0.46, "textSide": "left",  "trans": "whip_down",     "grade": "noir_ice",     "lens": False, "chorus": False, "start": 114.10, "end": 116.35,   "label": "Whirlpool Current Push"},
    {"id": 29, "type": "opus_geo_burst",    "subMode": "impact", "art": 18,       "fx": 0.36, "fy": 0.48, "textSide": "right", "trans": "hard_beat_cut", "grade": "noir_ice",     "lens": False, "chorus": False, "start": 116.35, "end": 116.65,   "label": "Emotional Blade Impact"},
    {"id": 30, "type": "opus_geo_burst",    "subMode": "orbital", "art": 18,      "fx": 0.36, "fy": 0.48, "textSide": "right", "trans": "flash_cut",     "grade": "noir_ice",     "lens": False, "chorus": False, "start": 116.65, "end": 120.65,   "label": "Orbital Tension Rings"},
    {"id": 31, "type": "editorial_frame",   "art": 18, "cam": "dolly_out_settle", "fx": 0.36, "fy": 0.48, "paperFrame": False, "textSide": "right", "compassSide": "left", "trans": "hard_beat_cut", "grade": "noir_ice",     "lens": False, "chorus": False, "start": 120.65, "end": 125.90,   "label": "Leave Me Alone Frame"},
    {"id": 32, "type": "blender_clean",     "clip": "b05", "clip_start": 0.00,    "clip_end": 4.00,          "textSide": "right", "trans": "iris_open",     "grade": "moon_silver",  "lens": False,  "chorus": False, "start": 125.90, "end": 129.90,   "label": "Wordless Moon Surface"},
    {"id": 33, "type": "blender_clean",     "clip": "b01", "clip_start": 1.20,    "clip_end": 4.50,          "textSide": "right", "trans": "shutter_wipe",  "grade": "moon_silver",  "lens": False, "chorus": False, "start": 129.90, "end": 133.20,   "label": "Moonlit Cathedral Aisle"},
    {"id": 34, "type": "blender_clean",     "clip": "b05", "clip_start": 1.20,    "clip_end": 4.00,          "textSide": "right", "trans": "whip_up",       "grade": "moon_silver",  "lens": False, "chorus": False, "start": 133.20, "end": 136.00,   "label": "Moonlit Ripples Ascend"},
    {"id": 35, "type": "editorial_frame",   "art": 10, "cam": "dolly_out_settle", "fx": 0.40, "fy": 0.48, "paperFrame": False, "textSide": "right", "compassSide": "left", "trans": "shutter_wipe",  "grade": "moon_silver",  "lens": False, "chorus": False, "start": 136.00, "end": 144.80,   "label": "Midnight Moon Frame"},
    {"id": 36, "type": "blender_clean",     "clip": "b05", "clip_start": 0.00,    "clip_end": 4.00,          "textSide": "left",  "trans": "whip_down",     "grade": "abyss",        "lens": False, "chorus": False, "start": 144.80, "end": 148.80,   "label": "Vanished Moon Ripples"},
    {"id": 37, "type": "editorial_full",    "art": 10, "cam": "tilt_descend",     "fx": 0.60, "fy": 0.48, "textSide": "left",  "trans": "hard_beat_cut", "grade": "abyss",        "lens": False, "chorus": False, "start": 148.80, "end": 153.00,   "label": "Vanished Abyss Drift"},
    {"id": 38, "type": "opus_geo_burst",    "subMode": "tunnel", "art": 4,        "fx": 0.38, "fy": 0.48, "textSide": "right", "trans": "whip_left",     "grade": "noir_ice",     "lens": False, "chorus": False, "start": 153.00, "end": 157.00,   "label": "Panic Blade Tunnel"},
    {"id": 39, "type": "editorial_frame",   "art": 18, "cam": "snap_dolly_in",    "fx": 0.36, "fy": 0.48, "paperFrame": False, "textSide": "right", "compassSide": "left", "trans": "whip_down",     "grade": "noir_ice",     "lens": False, "chorus": False, "start": 157.00, "end": 160.26,   "label": "Solitude Profile Frame"},
    {"id": 40, "type": "opus_geo_burst",    "subMode": "impact", "art": 11,       "fx": 0.38, "fy": 0.48, "textSide": "right", "trans": "hard_beat_cut", "grade": "dawn_gold",    "lens": False, "chorus": False, "start": 160.26, "end": 160.48,   "label": "Limit Lunge Blade Impact"},
    {"id": 41, "type": "opus_geo_burst",    "subMode": "tunnel", "art": 11,       "fx": 0.38, "fy": 0.48, "textSide": "right", "trans": "flash_cut",     "grade": "dawn_gold",    "lens": False, "chorus": False, "start": 160.48, "end": 163.80,   "label": "Limit Lunge Blade Tunnel"},
    {"id": 42, "type": "blender_clean",     "clip": "b06", "clip_start": 0.00,    "clip_end": 4.80,          "textSide": "left",  "warmth": 0.35, "trans": "iris_open",     "grade": "dawn_gold",    "lens": False, "chorus": False, "start": 163.80, "end": 168.60,   "label": "Dawn Ocean Ascension"},
    {"id": 43, "type": "editorial_frame",   "art": 19, "cam": "snap_dolly_in",    "fx": 0.56, "fy": 0.46, "paperFrame": True,  "textSide": "left",  "compassSide": "right", "warmth": 0.25, "trans": "whip_up",       "grade": "dawn_gold",    "lens": False, "chorus": False, "start": 168.60, "end": 170.48,   "label": "True Colors Paper Frame"},
    {"id": 44, "type": "opus_geo_burst",    "subMode": "impact", "art": 11,       "fx": 0.38, "fy": 0.48, "textSide": "right", "warmth": 0.35, "trans": "hard_beat_cut", "grade": "dawn_gold",    "lens": False, "chorus": False, "start": 170.48, "end": 170.85,   "label": "Climax Blade Impact"},
    {"id": 45, "type": "editorial_full",    "art": 11, "cam": "snap_dolly_in",    "fx": 0.36, "fy": 0.46, "textSide": "right", "compassSide": "left", "warmth": 0.35, "trans": "flash_cut",     "grade": "dawn_gold",    "lens": False, "chorus": True,  "start": 170.85, "end": 178.10,   "label": "Final Chorus Dawn"},
    {"id": 46, "type": "blender_clean",     "clip": "b06", "clip_start": 0.00,    "clip_end": 4.90,          "textSide": "left",  "warmth": 0.35, "trans": "whip_up",       "grade": "dawn_gold",    "lens": False, "chorus": True,  "start": 178.10, "end": 183.00,   "label": "Marine Snow Dawn"},
    {"id": 47, "type": "blender_clean",     "clip": "b03", "clip_start": 2.50,    "clip_end": 4.50,          "textSide": "left",  "warmth": 0.25, "trans": "shutter_wipe",  "grade": "dawn_gold",    "lens": False, "chorus": True,  "start": 183.00, "end": 185.00,   "label": "Golden Gallery Surge"},
    {"id": 48, "type": "opus_paper_grid",   "arts": [29, 30, 31, 32],             "textSide": "left",        "trans": "shutter_wipe",  "grade": "dawn_gold",    "lens": False, "chorus": True,  "start": 185.00, "end": 189.50,   "label": "Opus Paper Parallelogram Gallery"},
    {"id": 49, "type": "opus_geo_burst",    "subMode": "orbital", "art": 19,      "fx": 0.60, "fy": 0.46, "textSide": "left",  "warmth": 0.30, "trans": "whip_up",       "grade": "dawn_gold",    "lens": False, "chorus": True,  "start": 189.50, "end": 191.20,   "label": "Warm Orbital Surge"},
    {"id": 50, "type": "editorial_frame",   "art": 14, "cam": "snap_dolly_in",    "fx": 0.48, "fy": 0.46, "paperFrame": True,  "textSide": "none",  "warmth": 0.35, "trans": "whip_up",       "grade": "dawn_gold",    "lens": False, "chorus": True,  "start": 191.20, "end": 195.40,   "label": "Sunlit Hand Breakthrough Frame"},
    {"id": 51, "type": "editorial_full",    "art": 12, "cam": "dolly_out_settle", "fx": 0.60, "fy": 0.46, "textSide": "left",  "compassSide": "right", "warmth": 0.35, "trans": "flash_cut",     "grade": "dawn_gold",    "lens": False, "chorus": True,  "start": 195.40, "end": 206.10,   "label": "Aquamarine Smile"},
    {"id": 52, "type": "blender_clean",     "clip": "b06", "clip_start": 0.00,    "clip_end": 5.00,          "textSide": "left",  "warmth": 0.30, "trans": "shutter_wipe",  "grade": "dawn_gold",    "lens": False, "chorus": False, "start": 206.10, "end": 211.10,   "label": "Dawn Surface Clean"},
    {"id": 53, "type": "editorial_full",    "art": 12, "cam": "pan_left_track",   "fx": 0.58, "fy": 0.48, "textSide": "left",  "compassSide": "right", "warmth": 0.30, "trans": "iris_open",     "grade": "dawn_gold",    "lens": False, "chorus": False, "start": 211.10, "end": 217.9889, "label": "Dawn Horizon Finale"},
]


def main():
    assert len(SECTIONS) == 53
    kept_ai = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 29, 30, 31, 32}
    for i, s in enumerate(SECTIONS):
        assert s["id"] == i + 1, f"ID mismatch at idx {i}: {s['id']}"
        assert s["type"] in VALID_MODES, f"Invalid mode {s['type']} at S{s['id']}"
        if i > 0:
            assert abs(SECTIONS[i - 1]["end"] - s["start"]) < 1e-6, f"Gap at S{s['id']}"
        assert s["end"] > s["start"], f"Zero len at S{s['id']}"
        if "art" in s:
            assert s["art"] in kept_ai, f"Disallowed AI art {s['art']} at S{s['id']}"
        if "overlayArt" in s:
            assert s["overlayArt"] in kept_ai, f"Disallowed overlayArt {s['overlayArt']} at S{s['id']}"
        if "arts" in s:
            for aid in s["arts"]:
                assert aid in kept_ai, f"Disallowed arts entry {aid} at S{s['id']}"
        if "clip" in s:
            cid = s["clip"]
            assert s["clip_start"] >= 0.0 and s["clip_end"] <= CLIP_DURS[cid] + 1e-6, f"Clip bounds S{s['id']}"
            clip_span = s["clip_end"] - s["clip_start"]
            shot_span = s["end"] - s["start"]
            assert abs(clip_span - shot_span) < 0.05, f"Non-1.0x playback in S{s['id']}: {clip_span} vs {shot_span}"
    OUT_PATH.write_text(json.dumps(SECTIONS, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(SECTIONS)} v6 Opus sections -> {OUT_PATH}")


if __name__ == "__main__":
    main()
