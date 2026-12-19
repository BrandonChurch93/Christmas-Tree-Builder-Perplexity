"""The film of Dec 18 drawn again on ONE cloud graphics card: the film builder's copy of the lead's job.py of Dec 16.

Made ready by the lead's ruling (1584), Dec 18, 2026. NOT RUN. Nothing here starts by itself.
What differs from the lead's job.py (out/work/gpu/render/job.py, left untouched):
  1. the site is the folder dist beside this file: the kept site of the commit 5d1025eb (tools/pc/site.json there:
     branch agent/film-pc-site-c66, commit a3501d10, 102 files), the one the PC drew from;
  2. the recorder is render.mjs beside this file: tools/mac/render.mjs of 5d1025eb with the PC's own mend (its timer
     ends with its race; sha256 e33a9786...), the sum STATUS.md of the PC names;
  3. the address: format=hd&scene=blockout&look=all,nearneedle,quietbud,twigbrown,farfresh&fps=60, and in the spans
     of the close shots the word blur (the cut's bound times the focus 0.5), as tools/pc/film.mjs gave it: plan.json;
  4. the passes are the PC's 13 spans, the even frames of each first, then a film at 30 a second, then the odd;
  5. the unit before full scale is saved apart and never enters the film (it is drawn with no word blur);
  6. --proof N draws ONE frame of the grid of 60 by its span's own address, keeps it, and ends;
  7. the frames lie on the Volume and are committed after each pass, so the same --run goes on where it stopped;
  8. the join is the PC's (crf 16 and the lighter crf 20 under 20M, tagged bt709), and Music Take 01 is laid under
     the lighter film by the line of NOTE 5 (on the Volume: film_sound.mp4, and its parts of 80 MB if it is large); the checks (68.000 s, 4,080 frames, one sound stream, the picture
     stream the same before and after) are run there and written into record.json.
Submitted ONCE for a run, from this folder (the lead alone, on Brandon's word):
    CTB_LIMIT_S=1200 pplx gpu run -- modal run --detach card_job.py --run d18a --proof 1198
    CTB_LIMIT_S=<seconds> pplx gpu run -- modal run --detach card_job.py --run d18a
CTB_LIMIT_S: the function's limit of time, 300 to 28800 whole seconds; 10800 with no word (ruling (1585), 2).
"""
import hashlib
import json
import os
import shutil
import subprocess
import threading
import time
from pathlib import Path

import modal

HERE = Path(__file__).resolve().parent
DIST = Path(os.environ.get("CTB_LOCAL_DIST") or (HERE / "dist"))
PLAN = json.loads((HERE / "plan.json").read_text()) if (HERE / "plan.json").exists() else json.loads(Path("/job/plan.json").read_text())
CARD = os.environ.get("CTB_CARD") or "T4"  # the card of the run of Dec 16; another only by the lead's word
RECORDER_SUM = "e33a9786218da255e149a31f835d2398a83674a0a49bf41deba8bcc3f9afd498"
MUSIC_SUM = "39204f43befab60b6a6173ef4cc40695ab04dec690afcd721c2ce6661f137bff"
# THE LIMIT OF TIME of the function, a guard on the spend (ruling (1585), 2): the word CTB_LIMIT_S of the environment at
# the submission, a whole number of seconds; 10,800 with no word; refused below 300 or above 28,800.
_LIMIT_WORD = os.environ.get("CTB_LIMIT_S")
if _LIMIT_WORD is not None and not (_LIMIT_WORD.isdigit() and 300 <= int(_LIMIT_WORD) <= 28800):
    raise SystemExit(f"CTB_LIMIT_S={_LIMIT_WORD!r} is refused: a whole number of seconds from 300 to 28800 (no word: 10800). Nothing is submitted.")
LIMIT_S = int(_LIMIT_WORD) if _LIMIT_WORD is not None else 10800
HOME_NAME = "Christmas Tree Builder - Without Prompt - {w}x{h}.mp4"  # the film's name at home; on the Volume it is film_sound.mp4
VOLUME = "ctb-film-render"
QUERY = f"scene=blockout&look={PLAN['look']}&fps=60"  # the word format= is put before it by the size
# The middle frame of each of the 21 shots of cut/shots.json (read at 11:07 AM MT, Dec 16, 2026), on the 30 grid.
# on the grid of 30; doubled for the film of 60
MIDDLES = [60, 180, 300, 390, 450, 540, 660, 750, 810, 900, 1020, 1140, 1260, 1380, 1470, 1530, 1590, 1650, 1740, 1860, 1980]
NODE = "v20.20.2"  # the lead's own node, by node --version
PLAYWRIGHT = "1.65.1"  # the repository's own, by node_modules/playwright/package.json
LIMIT = 2 * 1024 * 1024 - 64 * 1024  # the sheet stays a small file
PART = 80 * 1024 * 1024  # a piece of a large film that one fetch brings back

app = modal.App("job-ctb-film-dec18")
volume = modal.Volume.from_name(VOLUME, create_if_missing=True)

image = (
    modal.Image.from_registry("ubuntu:24.04", add_python="3.11")
    .env({"DEBIAN_FRONTEND": "noninteractive", "PLAYWRIGHT_BROWSERS_PATH": "/ms-playwright"})
    .apt_install(
        "ca-certificates", "curl", "xz-utils", "ffmpeg",
        "libegl1", "libgl1", "libgles2", "libglvnd0", "libglx0", "libopengl0", "libvulkan1",
    )
    .run_commands(
        f"mkdir -p /opt/node && curl -fsSL https://nodejs.org/dist/{NODE}/node-{NODE}-linux-x64.tar.xz | tar -xJ -C /opt/node --strip-components=1",
        "ln -s /opt/node/bin/node /usr/local/bin/node && ln -s /opt/node/bin/npm /usr/local/bin/npm && ln -s /opt/node/bin/npx /usr/local/bin/npx",
        "node --version && npm --version",
        f"mkdir -p /job && cd /job && npm init -y >/dev/null && npm install --no-audit --no-fund playwright@{PLAYWRIGHT}",
        "cd /job && npx playwright install --with-deps chromium",
    )
    .pip_install("pillow")
    .env({"NVIDIA_DRIVER_CAPABILITIES": "all"})
    .add_local_file(str(HERE / "render.mjs"), "/job/render.mjs")
    .add_local_file(str(HERE / "plan.json"), "/job/plan.json")
    .add_local_file(str(HERE / "music-take-01.wav"), "/job/music-take-01.wav")
    .add_local_dir(str(DIST), "/job/dist")
)


def sh(cmd: str, timeout: int = 60) -> dict:
    try:
        r = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=timeout)
        return {"code": r.returncode, "out": r.stdout[-3000:], "err": r.stderr[-1200:]}
    except Exception as e:  # the record says what failed; the job goes on
        return {"code": -1, "out": "", "err": str(e)[:500]}


def card_libraries(rec: dict) -> str:
    """Finds the card maker's drawing libraries and names them to the loaders where no file does yet.

    Returns the folders to add to the library path, joined by colons (empty where the system finds them itself).
    """
    names = "libEGL_nvidia* libGLESv2_nvidia* libGLX_nvidia* libnvidia-eglcore* libnvidia-glcore* libnvidia-glsi* libnvidia-tls* libnvidia-glvkspirv* libnvidia-gpucomp*"
    expr = " -o ".join(f"-name '{n}'" for n in names.split())
    found = sh(f"find /usr /lib /lib64 /opt /run /etc \\( {expr} \\) 2>/dev/null | sort | head -n 60")["out"].split()
    rec["card_libraries"] = found
    rec["vendor_files_before"] = sh(
        "ls /usr/share/glvnd/egl_vendor.d /etc/glvnd/egl_vendor.d /usr/share/vulkan/icd.d /etc/vulkan/icd.d 2>&1 | head -n 30"
    )["out"]
    rec["ldconfig"] = sh("ldconfig -p | grep -i -E 'nvidia|libEGL\\.|libGLESv2\\.|libvulkan' | head -n 40")["out"]

    def pick(prefix: str):
        hits = [f for f in found if Path(f).name.startswith(prefix)]
        exact = [f for f in hits if Path(f).name == prefix + ".so.0"]
        return (exact or hits or [None])[0]

    wrote = []
    egl = pick("libEGL_nvidia")
    glx = pick("libGLX_nvidia")
    has_egl_file = sh("grep -l -i nvidia /usr/share/glvnd/egl_vendor.d/*.json /etc/glvnd/egl_vendor.d/*.json 2>/dev/null")["out"].strip()
    if egl and not has_egl_file:
        Path("/usr/share/glvnd/egl_vendor.d").mkdir(parents=True, exist_ok=True)
        Path("/usr/share/glvnd/egl_vendor.d/10_nvidia.json").write_text(
            json.dumps({"file_format_version": "1.0.0", "ICD": {"library_path": egl}})
        )
        wrote.append(f"egl vendor file for {egl}")
    has_vk_file = sh("grep -l -i nvidia /usr/share/vulkan/icd.d/*.json /etc/vulkan/icd.d/*.json 2>/dev/null")["out"].strip()
    if (glx or egl) and not has_vk_file:
        Path("/etc/vulkan/icd.d").mkdir(parents=True, exist_ok=True)
        Path("/etc/vulkan/icd.d/nvidia_icd.json").write_text(
            json.dumps({"file_format_version": "1.0.0", "ICD": {"library_path": glx or egl, "api_version": "1.3.277"}})
        )
        wrote.append(f"vulkan file for {glx or egl}")
    rec["vendor_files_written"] = wrote
    rec["vendor_files_found"] = {"egl": has_egl_file, "vulkan": has_vk_file}
    sh("ldconfig")
    folders = sorted({str(Path(f).parent) for f in found})
    return ":".join(folders)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


PNG_HEAD = b"\x89PNG\r\n\x1a\n"
PNG_END = b"\x00\x00\x00\x00IEND\xaeB`\x82"


def png_whole(path) -> bool:
    """True where the file is a PNG that begins with its mark and its first part, and ends with its end mark."""
    try:
        if os.path.getsize(path) < 57:
            return False
        with open(path, "rb") as f:
            head = f.read(16)
            f.seek(-12, os.SEEK_END)
            tail = f.read(12)
        return head[:8] == PNG_HEAD and head[12:16] == b"IHDR" and tail == PNG_END
    except OSError:
        return False


def remove_not_whole(fdir: Path) -> list:
    """Removes every frame file of the folder that is not a whole PNG; returns [name, bytes] of each removed, in order.

    The same look as fleet_job.py's (the marks at the head and at the end). A whole file is not opened for writing,
    not touched and not renamed.
    """
    gone: list = []
    for f in sorted(fdir.glob("f*.png")):
        if png_whole(f):
            continue
        try:
            size = f.stat().st_size
        except OSError:
            size = -1
        f.unlink()
        gone.append([f.name, size])
    return gone


@app.function(image=image, gpu=CARD, cpu=12, memory=24576, timeout=LIMIT_S, volumes={"/vol": volume})
def render(run: str = "d18a", size: int = 1080, pages: int = 6, proof: int = -1, tier: str = "final", limit_s: int = 0, card: str = "") -> str:
    fps, frames = 60, int(PLAN["frames"])
    if size not in (1080, 2160):
        return json.dumps({"state": "the size is 1080 or 2160"})
    W, H = (1920, 1080) if size == 1080 else (3840, 2160)
    query = ("format=hd&" if size == 1080 else "format=uhd&") + QUERY
    started = time.time()
    out = Path(f"/vol/render/{run}")
    (out / "stills").mkdir(parents=True, exist_ok=True)
    work = Path("/tmp/ctb")
    fdir = out / "frames"  # on the Volume: committed after each pass, so a run begun again goes on where it stopped
    fdir.mkdir(parents=True, exist_ok=True)
    udir = work / "unit"  # the unit and the proof are saved apart and never enter the film
    udir.mkdir(parents=True, exist_ok=True)
    # (1642) 3: every frame file is looked into at the start. One that is not a whole PNG (empty, or cut short by a
    # stop in the middle of its saving) is removed, so it is drawn anew and never taken as saved. A whole one stays
    # as it is and is passed by (a black frame is small and whole: it stays).
    not_whole = remove_not_whole(fdir)
    rec: dict = {
        "run": run, "fps": fps, "frames": frames, "size": size, "query": query, "pages": pages, "tier": tier, "proof": proof,
        "commit": PLAN["commit"], "focus": PLAN["focus"], "limit_s": limit_s or None, "limit_said": "the function's limit of time in force, by CTB_LIMIT_S at the submission (10800 with no word)" if limit_s else "NOT TOLD to the function", "card_asked": card or None, "frames_found_at_start": sum(1 for _ in fdir.glob("f*.png")), "removed_not_whole_at_start": not_whole,
        "started_utc": time.strftime("%Y-%m-%d %H:%M:%S", time.gmtime()), "passes": [], "notes": [], "held": [],
    }
    rows: dict = {}
    # A proof keeps its own record and summary, so the whole run of the same name does not write over them.
    RECORD, SUMMARY = ("proof-record.json", "proof-summary.json") if proof >= 0 else ("record.json", "summary.json")

    def say(text: str) -> None:
        print(f"[{run}] {text}", flush=True)

    def keep(commit: bool = False) -> None:
        rec["seconds"] = round(time.time() - started, 1)
        (out / RECORD).write_text(json.dumps(rec, indent=1) + "\n")
        if commit:
            volume.commit()

    def left() -> float:
        """Seconds still under the function's limit (a day where the limit was not told)."""
        return (limit_s - (time.time() - started)) if limit_s else 86400.0

    def name(n: int) -> Path:
        return fdir / f"f{n:05d}.png"

    rec["card"] = sh("nvidia-smi --query-gpu=name,driver_version,memory.total,memory.used,utilization.gpu --format=csv,noheader")
    rec["machine"] = {
        "cpus": os.cpu_count(), "memory": sh("head -n 2 /proc/meminfo")["out"], "node": sh("node --version")["out"].strip(),
        "disk": sh("df -m /tmp | tail -n 1")["out"].strip(), "ffmpeg": sh("ffmpeg -version | head -n 1")["out"].strip(),
    }
    try:
        rec["build"] = {
            "files": sum(1 for f in Path("/job/dist").rglob("*") if f.is_file()),
            "index_sha256": sha256(Path("/job/dist/index.html")),
            "recorder_sha256": sha256(Path("/job/render.mjs")), "recorder_is_the_pcs": sha256(Path("/job/render.mjs")) == RECORDER_SUM,
            "music_sha256": sha256(Path("/job/music-take-01.wav")), "music_is_take_01": sha256(Path("/job/music-take-01.wav")) == MUSIC_SUM,
        }
    except Exception as e:
        rec["build"] = {"error": str(e)[:300]}
    folders = card_libraries(rec)
    keep()
    say(f"card {rec['card']['out'].strip()}; cpus {os.cpu_count()}; disk {rec['machine']['disk']}; build {rec['build']}")
    say(f"frames whole at the start: {rec['frames_found_at_start']}; removed as not whole, to be drawn anew: {len(not_whole)} {not_whole[:12]}")
    if not_whole:
        keep(commit=True)  # the removal is on the Volume before any pass looks for its frames

    samples: list = []
    stop = threading.Event()

    def watch() -> None:
        while not stop.is_set():
            r = sh("nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader,nounits", 20)
            try:
                use, mem = [float(x) for x in r["out"].strip().split(",")[:2]]
                samples.append((round(time.time() - started, 1), use, mem))
            except Exception:
                pass
            stop.wait(5.0)

    base_env = dict(
        os.environ, CTB_DIST="/job/dist", CTB_TIER=tier,
        CTB_CALL_MS="240000", CTB_EXPECT_FRAMES=str(frames), NODE_OPTIONS="--max-old-space-size=12288",
    )
    if folders:
        base_env["LD_LIBRARY_PATH"] = ":".join(x for x in [folders, os.environ.get("LD_LIBRARY_PATH", "")] if x)

    def node_pass(label: str, start: int, end: int, step: int, block: int = 4, limit: int = 4000, word: str = "", into: Path = fdir, n_pages: int = pages) -> dict:
        t0 = time.time()
        recfile = work / f"{label}.json"
        env = dict(
            base_env, CTB_FROM=str(start), CTB_TO=str(end), CTB_STEP=str(step), CTB_BLOCK=str(block if n_pages > 1 else 8),
            CTB_REC=str(recfile), CTB_LABEL=label, CTB_OUT=str(into), CTB_QUERY=query + word, CTB_PAGES=str(n_pages),
        )
        p: dict = {"label": label, "from": start, "to": end, "step": step, "block": block, "query": query + word, "pages": n_pages}
        tail: list = []
        try:
            proc = subprocess.Popen(
                ["node", "/job/render.mjs"], cwd="/job", env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                text=True, bufsize=1,
            )
            timer = threading.Timer(max(30.0, min(float(limit), left() - 60.0)), proc.kill)
            timer.start()
            for line in proc.stdout:
                line = line.rstrip("\n")
                print(line, flush=True)
                tail.append(line[:400])
                del tail[:-12]
            proc.wait()
            timer.cancel()
            p["code"] = proc.returncode
        except Exception as e:
            p["code"] = -1
            p["error"] = str(e)[:600]
        sh("pkill -9 -f ms-playwright", 20)  # no browser of an ended pass stays behind
        p["tail"] = tail
        p["seconds"] = round(time.time() - t0, 1)
        try:
            r = json.loads(recfile.read_text())
            p["rows_of_pass"] = r.get("rows", []) if into != fdir else None
            for row in (r.get("rows", []) if into == fdir else []):
                rows[int(row["n"])] = row
            for key in ("film", "renderer", "reopened", "lostContexts"):
                p[key] = r.get(key)
            p["failed"] = (r.get("failed") or [])[:200]
            p["errors"] = (r.get("errors") or [])[:20]
            p["load_ms"] = r.get("loadMs")
            p["drawn"] = len(r.get("rows", []))
        except Exception as e:
            p["record_error"] = str(e)[:300]
        rec["passes"].append({k: v for k, v in p.items() if k != "rows_of_pass"})
        keep(commit=into == fdir)
        return p

    def encode(pattern: str, rate: int, count: int, target: Path, crf: int, extra: list) -> dict:
        tmp = work / target.name
        head = [
            "ffmpeg", "-y", "-loglevel", "error", "-framerate", str(rate), "-start_number", "0", "-i", pattern,
            "-frames:v", str(count), "-an", "-r", str(rate), "-c:v", "libx264", "-preset", "medium", "-crf", str(crf),
        ] + extra
        fine = head + [
            "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709:range=tv", "-colorspace", "bt709",
            "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-color_range", "tv", "-movflags", "+faststart", str(tmp),
        ]
        plain = head + ["-pix_fmt", "yuv420p", "-movflags", "+faststart", str(tmp)]
        info: dict = {"file": f"render/{run}/{target.name}", "rate": rate, "crf": crf, "frames": count}
        t0 = time.time()
        for way, cmd in (("BT.709 matrix, limited range, tagged with the sRGB curve", fine), ("the repository's plain recipe", plain)):
            try:
                r = subprocess.run(cmd, capture_output=True, text=True, timeout=7200)
                if r.returncode == 0 and tmp.exists() and tmp.stat().st_size > 10000:
                    info["way"] = way
                    break
                info.setdefault("errors", []).append(f"{way}: code {r.returncode}: {r.stderr[-600:]}")
            except Exception as e:
                info.setdefault("errors", []).append(f"{way}: {str(e)[:400]}")
        info["encode_seconds"] = round(time.time() - t0, 1)
        if "way" not in info:
            return info
        probe = sh(
            "ffprobe -v error -select_streams v:0 -show_entries "
            "stream=width,height,r_frame_rate,nb_frames,pix_fmt,color_space,color_transfer,color_primaries,color_range"
            f":format=duration,size -of json '{tmp}'",
            120,
        )
        try:
            info["probe"] = json.loads(probe["out"])
        except Exception:
            info["probe"] = probe
        shutil.copyfile(tmp, target)
        info["bytes"] = target.stat().st_size
        info["sha256"] = sha256(tmp)
        if info["bytes"] > PART + 8 * 1024 * 1024:
            parts = []
            with open(tmp, "rb") as f:
                i = 0
                while True:
                    chunk = f.read(PART)
                    if not chunk:
                        break
                    part = target.with_name(f"{target.name}.part{i:02d}")
                    part.write_bytes(chunk)
                    parts.append({"file": f"render/{run}/{part.name}", "bytes": len(chunk), "sha256": hashlib.sha256(chunk).hexdigest()})
                    i += 1
            info["parts"] = parts
        tmp.unlink(missing_ok=True)
        return info

    def summary(state: str) -> str:
        drawn = list(rows.values())
        return json.dumps({
            "run": run, "state": state, "fps": fps, "frames": frames, "size": size, "limit_s": limit_s or None, "commit": PLAN["commit"],
            "card": rec["card"]["out"].strip(),
            "renderer": next((p.get("renderer") for p in rec["passes"] if p.get("renderer")), None),
            "unit": rec.get("unit"),
            "frames_drawn": len(drawn),
            "frames_held": len(rec["held"]),
            "mean_draw_ms": round(sum(r.get("drawMs", 0) for r in drawn) / len(drawn)) if drawn else None,
            "mean_save_ms": round(sum(r.get("saveMs", 0) for r in drawn) / len(drawn)) if drawn else None,
            "passes": [[p["label"], p.get("code"), p.get("seconds"), p.get("drawn")] for p in rec["passes"]],
            "film": rec.get("film"),
            "share": rec.get("share"),
            "sound": {k: v for k, v in (rec.get("sound") or {}).items() if k != "probe"},
            "proof_frame": {k: v for k, v in (rec.get("proof_frame") or {}).items() if k != "rows"} or None,
            "checkpoint": rec.get("checkpoint"),
            "sheet": rec.get("sheet"),
            "seconds": round(time.time() - started, 1),
            "record_file": f"{VOLUME}: render/{run}/{RECORD}",
        })

    watcher = threading.Thread(target=watch, daemon=True)
    watcher.start()
    state = "failed"
    try:
        from PIL import Image, ImageStat

        def uname(n: int) -> Path:
            return udir / f"f{n:05d}.png"

        counts = PLAN.get("counts") or []
        drawings = 2 * sum(counts)  # of the whole film at the focus 0.5, by tools/pc/counts.json

        # 0. THE PROOF: one frame of the grid of 60 by its span's own address, by one browser; kept; nothing more.
        if proof >= 0:
            span = next((x for x in PLAN["spans"] if x["a"] <= proof < x["b"]), None)
            if span is None:
                state = f"the proof frame {proof} is not a frame of the film"
                return summary(state)
            p = node_pass("proof", proof, proof + 1, 1, limit=1500, word=span["word"], into=udir, n_pages=1)
            pr: dict = {
                "frame": proof, "span": [span["a"], span["b"]], "query": query + span["word"], "code": p.get("code"),
                "film": p.get("film"), "renderer": p.get("renderer"), "lost": p.get("lostContexts"), "rows": p.get("rows_of_pass"),
                "load_ms": p.get("load_ms"), "errors": p.get("errors"),
            }
            f = uname(proof)
            if f.exists():
                im = Image.open(f)
                pr.update({"size": list(im.size), "bytes": f.stat().st_size, "sha256": sha256(f),
                           "stddev": round(ImageStat.Stat(im.convert("L").resize((480, 270))).stddev[0], 2)})
                (out / "proof").mkdir(parents=True, exist_ok=True)
                shutil.copyfile(f, out / "proof" / f.name)
                jpg = out / "proof" / f"f{proof:05d}.jpg"
                for quality in (92, 85, 75, 60, 45):  # under 2 MiB, for the plain read
                    im.convert("RGB").save(jpg, "JPEG", quality=quality)
                    if jpg.stat().st_size <= LIMIT:
                        break
                pr["jpg"] = {"file": f"render/{run}/proof/{jpg.name}", "bytes": jpg.stat().st_size, "quality": quality, "sha256": sha256(jpg)}
                pr["png"] = f"render/{run}/proof/{f.name}"
                try:
                    ms = float((pr["rows"] or [{}])[0].get("drawMs", 0))
                    c = counts[proof // 2]
                    if ms > 0 and c > 0:
                        pr["ms_a_drawing"] = round(ms / c, 2)
                        pr["estimate_whole_draw_seconds"] = round(drawings * ms / c / 1000 / max(pages, 1))
                        pr["estimate_said"] = f"AN ESTIMATE: {drawings} drawings at this frame's time a drawing, shared by {pages} browsers as if each drew as fast as one alone; the saving, the loads and the join are not in it"
                except Exception as e:
                    pr["estimate_error"] = str(e)[:200]
            ok = (
                p.get("code") == 0 and f.exists() and pr.get("size") == [W, H] and pr.get("stddev", 0) >= 1.0
                and (p.get("film") or {}).get("frames") == frames and not p.get("lostContexts")
            )
            pr["ok"] = ok
            rec["proof_frame"] = pr
            keep(commit=True)
            say(f"the proof: {json.dumps({k: v for k, v in pr.items() if k != 'rows'})}")
            state = "the proof frame is drawn and kept; nothing more was asked" if ok else "THE PROOF FRAME FAILED"
            return summary(state)

        # 1. The unit before full scale: frames spread over the whole film, drawn by all the browsers in small blocks,
        #    with no word blur, saved APART: none of them enters the film.
        ustep = max(2, (frames // 48) // 2 * 2)
        unit_frames = list(range(0, frames, ustep))
        p = node_pass("unit", 0, frames, ustep, block=4, limit=3000, into=udir)
        film = p.get("film") or {}
        have = [n for n in unit_frames if uname(n).exists()]
        unit: dict = {"step": ustep, "asked": len(unit_frames), "drawn": len(have), "film": film, "code": p.get("code"), "lost": p.get("lostContexts"), "reopened": p.get("reopened")}
        flat = 0
        wrong = 0
        try:
            for n in have:
                im = Image.open(uname(n))
                if im.size != (W, H):
                    wrong += 1
                if ImageStat.Stat(im.convert("L").resize((480, 270))).stddev[0] < 1.0:
                    flat += 1
        except Exception as e:
            unit["picture_error"] = str(e)[:300]
        unit.update({"flat": flat, "wrong_size": wrong})
        u = p.get("rows_of_pass") or []
        if u:
            unit["mean_draw_ms"] = round(sum(r.get("drawMs", 0) for r in u) / len(u))
            unit["mean_save_ms"] = round(sum(r.get("saveMs", 0) for r in u) / len(u))
            plain = [r for r in u if not next(x for x in PLAN["spans"] if x["a"] <= int(r["n"]) < x["b"])["word"]]
            c = sum(counts[int(r["n"]) // 2] for r in plain)
            if c:
                unit["ms_a_drawing"] = round(sum(r.get("drawMs", 0) for r in plain) / c, 2)
                unit["estimate_whole_seconds"] = round((drawings * unit["ms_a_drawing"] + frames * unit["mean_save_ms"]) / 1000 / max(pages, 1))
                unit["estimate_said"] = "AN ESTIMATE, by the unit's frames outside the close shots; the loads of 26 passes and the join are not in it"
        ok = (
            p.get("code") == 0 and len(have) == len(unit_frames) and wrong == 0 and flat * 2 <= len(have)
            and film.get("frames") == frames and film.get("fps") in (None, fps) and "picture_error" not in unit
            and not p.get("lostContexts")
        )
        unit["ok"] = ok
        rec["unit"] = unit
        keep(commit=True)
        say(f"the unit: {json.dumps(unit)}")
        if not ok:
            state = "stopped after the unit: it is not whole, or the page's film is not the one meant, or frames are blank, or the card's context was lost"
            rec["notes"].append(state)
            return summary(state)
        shutil.rmtree(udir, ignore_errors=True)

        # 2. The passes: the PC's 13 spans, each with its own address; the even frames of every span first, so a whole
        #    film at half the rate stands early; then the odd. A frame that is saved is passed by.
        for i, (label, parity) in enumerate((("even", 0), ("odd", 1))):
            for j, x in enumerate(PLAN["spans"]):
                first = x["a"] if (x["a"] - parity) % 2 == 0 else x["a"] + 1
                if left() < 180:
                    state = f"STOPPED BEFORE THE LIMIT of {limit_s} s, at the pass {label}-{j:02d}: the frames drawn are kept on the Volume; the same line with a longer CTB_LIMIT_S goes on at the first missing frame. NO FILM IS JOINED."
                    rec["notes"].append(state)
                    return summary(state)
                p = node_pass(f"{label}-{j:02d}", first, x["b"], 2, block=4, limit=14000, word=x["word"])
                say(f"pass {label}-{j:02d} ({first} to {x['b']}{x['word']}): code {p.get('code')}, {p.get('seconds')} s, drawn {p.get('drawn')}, lost {p.get('lostContexts')}, reopened {p.get('reopened')}")
            if i == 0:
                even = work / "even"
                even.mkdir(exist_ok=True)
                k = 0
                for n in range(0, frames, 2):
                    if name(n).exists():
                        link = even / f"f{k:05d}.png"
                        if not link.exists():
                            os.symlink(name(n), link)
                        k += 1
                if k:
                    rec["checkpoint"] = encode(str(even / "f%05d.png"), fps // 2, k, out / f"checkpoint_even_{fps // 2}fps.mp4", 18, [])
                keep(commit=True)
                say(f"the checkpoint film: {json.dumps(rec.get('checkpoint'))[:500]}")

        # 3. What is still missing is held from a neighbour, and told.
        missing = [n for n in range(frames) if not name(n).exists()]
        if len(missing) == frames:
            state = "failed: no frame was drawn"
            rec["notes"].append(state)
            return summary(state)
        for n in missing:
            src = next((m for m in range(n - 1, -1, -1) if name(m).exists()), None)
            if src is None:
                src = next(m for m in range(n + 1, frames) if name(m).exists())
            shutil.copyfile(name(src), name(n))
            rec["held"].append([n, src])
        if missing:
            say(f"HELD FRAMES, TOLD LOUDLY: {len(missing)} frames could not be drawn and are held from a neighbour: {missing[:60]}")
        rec["tiny"] = [n for n in range(frames) if name(n).stat().st_size < 20000][:200]
        keep()

        # 4. The film, the lighter copy, the sheet, the stills, the per-frame record, the sums.
        pattern = str(fdir / "f%05d.png")
        rec["film"] = encode(pattern, fps, frames, out / "film.mp4", 16, [])
        keep(commit=True)
        say(f"the film: {json.dumps(rec['film'])[:700]}")
        rec["share"] = encode(pattern, fps, frames, out / "film_share.mp4", 20, ["-maxrate", "20M", "-bufsize", "40M"])
        keep(commit=True)
        say(f"the lighter copy: {json.dumps(rec['share'])[:500]}")
        # The sound: Music Take 01 under the lighter film by the line of NOTE 5 (the picture copied, not drawn again).
        try:
            pic = out / "film_share.mp4"
            named = out / "film_sound.mp4"  # no space in a name on the Volume; at home it is HOME_NAME
            tmp = work / "with-sound.mp4"
            tmp.unlink(missing_ok=True)
            r = subprocess.run([
                "ffmpeg", "-n", "-loglevel", "error", "-i", str(pic), "-i", "/job/music-take-01.wav", "-map", "0:v:0", "-map", "1:a:0",
                "-c:v", "copy", "-af", "volume=-1.5dB,afade=t=in:st=0:d=0.02", "-c:a", "aac", "-b:a", "320k", "-ar", "48000",
                "-t", "68", "-movflags", "+faststart", str(tmp),
            ], capture_output=True, text=True, timeout=1800)
            snd: dict = {"file": f"render/{run}/{named.name}", "home_name": HOME_NAME.format(w=W, h=H), "code": r.returncode, "err": r.stderr[-600:]}
            if r.returncode == 0 and tmp.exists():
                pr = json.loads(sh(f"ffprobe -v error -show_entries format=duration,size:stream=codec_type,codec_name,nb_frames,r_frame_rate,start_time,sample_rate,channels,width,height -of json '{tmp}'", 120)["out"])
                st = pr.get("streams", [])
                v = [x for x in st if x.get("codec_type") == "video"]
                au = [x for x in st if x.get("codec_type") == "audio"]
                m0 = sh(f"ffmpeg -v error -i '{pic}' -map 0:v:0 -c copy -f md5 -", 600)["out"].strip()
                m1 = sh(f"ffmpeg -v error -i '{tmp}' -map 0:v:0 -c copy -f md5 -", 600)["out"].strip()
                loud = sh(f"ffmpeg -nostats -hide_banner -i '{tmp}' -map 0:a:0 -af ebur128=peak=true -f null - 2>&1 | grep -E 'I:|Peak:' | tail -n 2", 600)["out"].strip()
                snd.update({
                    "probe": pr, "seconds": float(pr["format"]["duration"]), "picture_frames": int(v[0]["nb_frames"]) if v else None,
                    "picture_streams": len(v), "sound_streams": len(au), "picture_md5_before": m0, "picture_md5_after": m1, "loudness": loud,
                })
                snd["ok"] = (
                    abs(snd["seconds"] - 68.0) < 0.0005 and snd["picture_frames"] == frames == 4080 and v[0].get("r_frame_rate") == "60/1"
                    and len(v) == 1 and len(au) == 1
                    and bool(m0) and m0 == m1
                )
                shutil.copyfile(tmp, named)
                snd["bytes"] = named.stat().st_size
                snd["sha256"] = sha256(tmp)
                if snd["bytes"] > PART + 8 * 1024 * 1024:
                    parts = []
                    with open(tmp, "rb") as f:
                        i = 0
                        while True:
                            chunk = f.read(PART)
                            if not chunk:
                                break
                            part = named.with_name(f"{named.name}.part{i:02d}")
                            part.write_bytes(chunk)
                            parts.append({"file": f"render/{run}/{part.name}", "bytes": len(chunk), "sha256": hashlib.sha256(chunk).hexdigest()})
                            i += 1
                    snd["parts"] = parts
                tmp.unlink(missing_ok=True)
            rec["sound"] = snd
        except Exception as e:
            rec["sound"] = {"error": str(e)[:600]}
        keep(commit=True)
        say(f"the film with its sound: {json.dumps({k: v for k, v in rec['sound'].items() if k != 'probe'})[:900]}")
        try:
            from PIL import Image

            mult = max(1, round(fps / 30))
            tiles = []
            stills = []
            for m in MIDDLES:
                n = min(m * mult, frames - 1)
                im = Image.open(name(n)).convert("RGB")
                still = out / "stills" / f"f{n:05d}.jpg"
                im.save(still, "JPEG", quality=92)
                stills.append({"file": f"render/{run}/stills/{still.name}", "bytes": still.stat().st_size})
                tiles.append((n, im.resize((640, 360), Image.LANCZOS)))
            cols = 4
            sheet = Image.new("RGB", (cols * 640, ((len(tiles) + cols - 1) // cols) * 360), (0, 0, 0))
            for i, (_, tile) in enumerate(tiles):
                sheet.paste(tile, ((i % cols) * 640, (i // cols) * 360))
            for quality in (88, 78, 66, 50):
                sheet.save(out / "sheet.jpg", "JPEG", quality=quality)
                if (out / "sheet.jpg").stat().st_size <= LIMIT:
                    break
            rec["sheet"] = {"file": f"render/{run}/sheet.jpg", "bytes": (out / "sheet.jpg").stat().st_size, "order": [n for n, _ in tiles], "columns": cols}
            rec["stills"] = stills
        except Exception as e:
            rec["pictures_error"] = str(e)[:600]
        ordered = [rows[n] for n in sorted(rows)]
        (out / "frames.json").write_text(json.dumps({
            "run": run, "fps": fps, "frames": frames, "columns": ["n", "w", "drawMs", "saveMs", "ui", "hash"],
            "rows": [[r.get("n"), r.get("w"), r.get("drawMs"), r.get("saveMs"), r.get("ui"), r.get("hash")] for r in ordered],
        }) + "\n")
        sums = []
        for f in sorted(out.iterdir()):
            if f.is_file() and f.name not in ("record.json", "summary.json", "proof-record.json", "proof-summary.json", "sums.txt"):
                sums.append(f"{sha256(f)}  {f.name}")
        (out / "sums.txt").write_text("\n".join(sums) + "\n")
        rec["sums"] = sums
        if "way" not in (rec.get("film") or {}):
            state = "the frames are drawn, the encode failed"
        elif not (rec.get("sound") or {}).get("ok"):
            state = "the picture is joined; THE SOUND IS NOT LAID OR A CHECK OF IT FAILED" + (f"; {len(rec['held'])} held frames" if rec["held"] else "")
        elif rec["held"]:
            state = f"whole with its sound, with {len(rec['held'])} held frames"
        else:
            state = "whole with its sound: 68.000 s, 4,080 frames, one sound stream, the picture stream untouched by the sound's join"
    except Exception as e:
        state = f"failed: {str(e)[:500]}"
        rec["notes"].append(state)
    finally:
        stop.set()
        watcher.join(timeout=30)
        rec["card_use"] = {
            "samples": len(samples),
            "highest_use_percent": max((s[1] for s in samples), default=None),
            "highest_memory_mib": max((s[2] for s in samples), default=None),
            "mean_use_percent": round(sum(s[1] for s in samples) / len(samples), 1) if samples else None,
            "every_twelfth": samples[::12][:120],
        }
        rec["state"] = state
        try:
            keep(commit=True)
        except Exception as e:
            print(f"[{run}] the record could not be kept: {e}", flush=True)
        try:
            # Short, beside the record: the state, the passes, the film, its parts with their bytes and sha256.
            (out / SUMMARY).write_text(summary(state) + "\n")
            size_of_record = (out / RECORD).stat().st_size
            if size_of_record > LIMIT:
                print(f"[{run}] {RECORD} is {size_of_record} bytes, over the plain read: {SUMMARY} holds the short of it", flush=True)
            volume.commit()
        except Exception as e:
            print(f"[{run}] the summary could not be kept: {e}", flush=True)
        say(f"ended: {state}")
    return summary(state)


@app.local_entrypoint()
def main(run: str = "d18a", size: int = 1080, pages: int = 6, proof: int = -1, tier: str = "final"):
    if sha256(HERE / "render.mjs") != RECORDER_SUM or sha256(HERE / "music-take-01.wav") != MUSIC_SUM:
        raise SystemExit("the recorder or the music beside this file is not the one named: nothing is submitted")
    call = render.spawn(run=run, size=size, pages=pages, proof=proof, tier=tier, limit_s=LIMIT_S, card=CARD)
    print(f"the limit of time in force: {LIMIT_S} s; the card asked: {CARD}", flush=True)
    print(f"Function call ID: {call.object_id}", flush=True)
