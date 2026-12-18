#!/bin/sh
# THE FILM DRAWN ON A MAC, by the lead's own recorder (render.mjs beside this file, unedited but for the word CTB_FRAME_TRIES), one browser at a time.
# Decision (852) of Dec 16, 2026. Run from the repo's root, after npm ci, npx playwright install chromium and
# VITE_CTB_REVIEW=1 npm run build (the review build, the only kind that has drawn the film; decision (853)):
#   sh tools/mac/film.sh check    draws 14 trial frames, reports, draws no film
#   sh tools/mac/film.sh draw     the even frames (a whole film at 30 a second), then the odd, then the join
#   sh tools/mac/film.sh join     the silent film at 60 a second from the 4,080 frames
#   sh tools/mac/film.sh status   how many frames are saved
# It edits nothing in the repo. All it writes lies under ~/ctb-film and on the Desktop.
# Plain sh, no arrays: the Mac's own shell is an old one.

# THE FILM'S WORDS: one line, set by the lead. The look's words are decision (832)'s, with the two of decision (912)
# from the fifty-fifth cut on: roundblade and bladegreen. A build that does not know a word passes it by.
QUERY="${CTB_QUERY:-format=hd&scene=blockout&look=all,nearneedle,quietbud,twigbrown,roundblade,bladegreen&fps=60}"
FRAMES=4080
FPS=60
# The film's spans on the grid of 60, in the film's order, the end not drawn; n near (lens points), w wide.
SPANS="n:0:240 w:240:720 n:720:840 w:840:960 n:960:1200 w:1200:1680 n:1680:1920 w:1920:2880 n:2880:3120 w:3120:3360 n:3360:3428 w:3428:3885 n:3885:4080"
# The trial: a name, the first frame, the first not drawn, the step, the card's seconds a frame (one T4, one browser).
TRIAL="shot1:60:121:60:13.0 S06:1050:1141:90:13.0 L3:2924:2941:16:12.3 L4twinkle:3014:3017:2:42.4 S10:1830:1833:2:7.6 S21:4000:4003:2:16.7 wide:2664:2667:2:1.19"
NAME="Christmas Tree Builder"

REPO=$(pwd)
W="${CTB_HOME:-$HOME/ctb-film}"
JS="${CTB_RENDER_JS:-$REPO/tools/mac/render.mjs}"
DESK="${CTB_DESK:-$HOME/Desktop}"
NEED_GB="${CTB_NEED_GB:-40}"
STOP_GB="${CTB_STOP_GB:-10}"

say() { printf '%s\n' "$*"; }
die() { say "STOPPED: $*"; exit 1; }
free_gb() { df -k "$W" | awk 'NR==2 { printf "%d", $4 / 1048576 }'; }
sum() { if command -v shasum >/dev/null 2>&1; then shasum -a 256 "$1" | cut -c1-64; else sha256sum "$1" | cut -c1-64; fi; }
frame() { printf '%s/frames/f%05d.png' "$W" "$1"; }
clock() { date '+%Y-%m-%d %H:%M:%S'; }

# One line of a record of the recorder: renderer | drawn | mean draw s | mean save s | samples | lost | reopened | errors | first error
READ='const fs=require("fs");let r;try{r=JSON.parse(fs.readFileSync(process.argv[1],"utf8"))}catch(e){console.log(["none",0,0,0,0,0,0,1,"no record: "+String(e).slice(0,160)].join("|"));process.exit(0)}
const rows=r.rows||[];const m=(k)=>rows.length?(rows.reduce((a,x)=>a+(x[k]||0),0)/rows.length/1000).toFixed(2):"0";
console.log([String(r.renderer||"none").replace(/[|\n]/g," "),rows.length,m("drawMs"),m("saveMs"),rows.map((x)=>x.samples==null?"?":x.samples).join(","),r.lostContexts||0,r.reopened||0,(r.errors||[]).length,String((r.errors||[])[0]||"").replace(/[|\n]/g," ").slice(0,260)].join("|"))'

# THE MARK OF THIS RUN'S OWN BROWSER (decision (853), mend A). Every browser this tool opens carries one added word,
# --ctb-film-pass=p<the number of this run>p, which the browser bears and does not read. A browser left behind by an
# ended pass is ended BY THAT WORD ALONE: no other browser, no other Playwright, no other program on this Mac.
MARK="ctb-film-pass=p$$p"
end_browser() { pkill -9 -f "$MARK" >/dev/null 2>&1; return 0; }

# One pass of the recorder: label, first frame, first not drawn, step, folder of frames, the browser's added words.
pass() {
  rec="$W/rec/$1-$(date +%Y%m%d-%H%M%S).json"
  CTB_DIST="$REPO/dist" CTB_OUT="$5" CTB_REC="$rec" CTB_TIER=final CTB_QUERY="$QUERY" CTB_FROM="$2" CTB_TO="$3" \
    CTB_STEP="$4" CTB_PAGES=1 CTB_BLOCK=8 CTB_ARGS="$6 --$MARK" CTB_LABEL="$1" CTB_EXPECT_FRAMES="$FRAMES" DEBUG=pw:browser \
    node "$JS" >> "$W/log/$1.log" 2>&1
  code=$?
  end_browser   # no browser of an ended pass stays behind
  line=$(node -e "$READ" "$rec")
  say "$code|$line"
}

need() {
  [ -f "$JS" ] || die "the recorder is not at $JS"
  [ -f "$REPO/dist/index.html" ] || die "no build at $REPO/dist: run VITE_CTB_REVIEW=1 npm run build first"
  command -v node >/dev/null 2>&1 || die "node is not installed"
  mkdir -p "$W/frames" "$W/rec" "$W/log" "$W/out" "$W/check"
}

count() {  # the saved frames of one parity
  n=0; k=$1
  while [ "$k" -lt "$FRAMES" ]; do [ -f "$(frame "$k")" ] && n=$((n + 1)); k=$((k + 2)); done
  say "$n"
}

status() {
  say "frames saved: even $(count 0) of $((FRAMES / 2)), odd $(count 1) of $((FRAMES / 2)), in $W/frames; free disk $(free_gb) GB"
}

check() {
  need
  say "=== THE MAC CHECK, $(clock) ==="
  command -v sw_vers >/dev/null 2>&1 && say "macOS: $(sw_vers -productVersion)"
  command -v sysctl >/dev/null 2>&1 && say "chip: $(sysctl -n machdep.cpu.brand_string 2>/dev/null), cores $(sysctl -n hw.ncpu 2>/dev/null), memory $(( $(sysctl -n hw.memsize 2>/dev/null || echo 0) / 1073741824 )) GB"
  command -v system_profiler >/dev/null 2>&1 && system_profiler SPHardwareDataType SPDisplaysDataType 2>/dev/null | grep -E 'Model Name|Model Identifier|Chip|Total Number of Cores|Memory|Chipset Model|Metal' | sed 's/^ */machine: /'
  command -v pmset >/dev/null 2>&1 && say "power: $(pmset -g batt | head -1)"
  say "the eight busiest programs now (share of one core, name); another render here makes the seconds below worth little:"
  ps -Ao pcpu,comm 2>/dev/null | sort -rn | head -8
  say "node: $(node -v)"
  major=$(node -v | sed 's/^v//; s/\..*//')
  [ "$major" -ge 20 ] || die "node must be 20 or newer"
  command -v ffmpeg >/dev/null 2>&1 || die "ffmpeg is not installed (brew install ffmpeg)"
  say "ffmpeg: $(ffmpeg -version | head -1)"
  say "playwright: $(node -e 'console.log(require("playwright/package.json").version)' 2>&1 | head -1)"
  say "repo head: $(git rev-parse HEAD 2>&1), files changed in the repo: $(git status --porcelain 2>/dev/null | wc -l | tr -d ' ')"
  say "recorder sha256: $(sum "$JS")"
  say "the film's words: $QUERY"
  gb=$(free_gb)
  say "free disk: $gb GB (the film's frames need about 16 GB, the films about 1 GB)"
  [ "$gb" -ge "$NEED_GB" ] || die "under $NEED_GB GB free"
  rm -rf "$W/check"; mkdir -p "$W/check"
  # What draws: the recorder refuses a software drawer by itself. Its own browser words are a Linux card's, so the
  # Mac's are tried after them, in this order; the first that draws by the chip is kept for the draw.
  ok=""
  for words in "--use-angle=metal" "--use-angle=gl" "none"; do
    w="$words"; [ "$w" = none ] && w=""
    say "trying the browser's added words: $words"
    out=$(pass check-shot1 60 121 60 "$W/check" "$w")
    say "  shot1|$out"
    drawn=$(say "$out" | cut -d'|' -f3)
    if [ "$drawn" -ge 1 ] 2>/dev/null; then ok=yes; say "$words" > "$W/args.txt"; first="$out"; break; fi
  done
  [ -n "$ok" ] || die "NO DRAWING BY THE CHIP under any of the three sets of words. The lines above hold the browser's own word for what draws. Send them back whole."
  say "WHAT DRAWS: $(say "$first" | cut -d'|' -f2)"
  say "the browser's added words kept for the draw: $(cat "$W/args.txt")"
  w=$(cat "$W/args.txt"); [ "$w" = none ] && w=""
  : > "$W/check/table.txt"
  for t in $TRIAL; do
    name=$(say "$t" | cut -d: -f1); a=$(say "$t" | cut -d: -f2); b=$(say "$t" | cut -d: -f3); c=$(say "$t" | cut -d: -f4); card=$(say "$t" | cut -d: -f5)
    if [ "$name" = shot1 ]; then out="$first"; else out=$(pass "check-$name" "$a" "$b" "$c" "$W/check" "$w"); fi
    say "$name|$a|$((a + c))|$card|$out" >> "$W/check/table.txt"
  done
  say ""
  say "SECONDS A FRAME, 1920 by 1080, final tier, one browser (each pair's first frame counted in):"
  say "kind | frames | draw s a frame here | the card's | save s | samples | lost contexts | reopened | errors"
  awk -F'|' '{ printf "%s | %s, %s | %s | %s | %s | %s | %s | %s | %s %s\n", $1, $2, $3, $8, $4, $9, $10, $11, $12, $13, $14 }' "$W/check/table.txt"
  say ""
  # The whole film by these seconds: each span by the kind nearest to it (S04 by the mean of L3 and L4, S19's near
  # part by S10). An estimate.
  awk -F'|' '{ t[$1] = $8 + $9; d[$1] = $7 } END {
    for (k in d) if (d[k] < 2) bad = bad " " k;
    near = 240 * t["shot1"] + 120 * (t["L3"] + t["L4twinkle"]) / 2 + 240 * t["S06"] + 240 * t["S10"] + 120 * t["L3"] + 120 * t["L4twinkle"] + 68 * t["S10"] + 195 * t["S21"];
    wide = 2737 * t["wide"];
    printf "ESTIMATE for the whole film at 60 a second, one browser: %.1f hours (near frames %.1f, wide frames %.1f); the even frames alone, a film at 30 a second: %.1f hours.\n", (near + wide) / 3600, near / 3600, wide / 3600, (near + wide) / 7200;
    if (bad != "") printf "THE ESTIMATE IS NOT WHOLE: these kinds drew fewer than 2 frames:%s\n", bad;
  }' "$W/check/table.txt"
  d="$DESK/CTB Mac check"
  rm -rf "$d"; mkdir -p "$d"
  cp "$W"/check/f*.png "$d"/ 2>/dev/null
  say "trial frames copied to $d: $(ls "$d" | grep -c png) of 14 (attach them in the chat)"
  say "free disk after: $(free_gb) GB"
  say "=== END OF THE CHECK. Draw no film. Stop and wait. ==="
}

film() {  # pattern, rate, frames, crf, target, extra words of the encoder
  # The card's recipe (job.py, encode) and one word more, setparams: a newer ffmpeg (8.0.1, measured Dec 16) drops the
  # tags of the curve and the primaries without it. The pictures in the film are the same with and without.
  rm -f "$5"
  say "ffmpeg -y -loglevel error -framerate $2 -start_number 0 -i $1 -frames:v $3 -an -r $2 -c:v libx264 -preset medium -crf $4 $6 -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709:range=tv -colorspace bt709 -color_primaries bt709 -color_trc iec61966-2-1 -color_range tv -movflags +faststart <the file>"
  # shellcheck disable=SC2086
  ffmpeg -y -loglevel error -framerate "$2" -start_number 0 -i "$1" -frames:v "$3" -an -r "$2" -c:v libx264 -preset medium -crf "$4" $6 \
    -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709:range=tv -colorspace bt709 -color_primaries bt709 -color_trc iec61966-2-1 \
    -color_range tv -movflags +faststart "$5" || {
      say "the tagged recipe failed; the plain one is tried"
      # shellcheck disable=SC2086
      ffmpeg -y -loglevel error -framerate "$2" -start_number 0 -i "$1" -frames:v "$3" -an -r "$2" -c:v libx264 -preset medium -crf "$4" $6 \
        -pix_fmt yuv420p -movflags +faststart "$5" || die "ffmpeg could not make $5"
    }
  ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,pix_fmt,color_space,color_transfer,color_primaries,color_range:format=duration,size -of compact "$5"
  say "sha256 $(sum "$5")  $5"
}

checkpoint() {  # the even frames as a whole film at 30 a second
  [ -f "$W/out/$NAME - Silent Picture 30 fps - 1920x1080.mp4" ] && return 0
  rm -rf "$W/even"; mkdir -p "$W/even"
  k=0
  while [ "$k" -lt $((FRAMES / 2)) ]; do ln -s "$(frame $((2 * k)))" "$(printf '%s/even/f%05d.png' "$W" "$k")"; k=$((k + 1)); done
  say "THE EVEN FRAMES ARE WHOLE, $(clock): the film at 30 a second"
  film "$W/even/f%05d.png" $((FPS / 2)) $((FRAMES / 2)) 18 "$W/out/$NAME - Silent Picture 30 fps - 1920x1080.mp4" ""
  mkdir -p "$DESK/$NAME"; cp "$W/out/$NAME - Silent Picture 30 fps - 1920x1080.mp4" "$DESK/$NAME/"
  say "copied to $DESK/$NAME/"
}

join() {
  need
  missing=""; m=0; k=0
  while [ "$k" -lt "$FRAMES" ]; do [ -f "$(frame "$k")" ] || { m=$((m + 1)); [ "$m" -le 40 ] && missing="$missing $k"; }; k=$((k + 1)); done
  [ "$m" -eq 0 ] || die "$m frames are not saved, so no film is joined. The first of them:$missing. Run the draw again."
  say "THE JOIN, $(clock): $FRAMES frames at $FPS a second, no sound"
  film "$W/frames/f%05d.png" "$FPS" "$FRAMES" 16 "$W/out/$NAME - Silent Picture 60 fps - 1920x1080.mp4" ""
  film "$W/frames/f%05d.png" "$FPS" "$FRAMES" 20 "$W/out/$NAME - Silent Picture 60 fps Share - 1920x1080.mp4" "-maxrate 20M -bufsize 40M"
  mkdir -p "$DESK/$NAME"
  cp "$W/out/$NAME - Silent Picture 60 fps - 1920x1080.mp4" "$W/out/$NAME - Silent Picture 60 fps Share - 1920x1080.mp4" "$DESK/$NAME/"
  ls -l "$DESK/$NAME/"
  say "free disk: $(free_gb) GB. The frames stay in $W/frames until the lead says they may go."
  say "=== THE FILM IS JOINED, $(clock) ==="
}

draw() {
  need
  [ -f "$W/args.txt" ] || die "no check has passed on this Mac: run the check first"
  if command -v pmset >/dev/null 2>&1; then pmset -g batt | head -1 | grep -q 'AC Power' || die "the Mac is on its battery: plug it in and run the same command again"; fi
  w=$(cat "$W/args.txt"); [ "$w" = none ] && w=""
  say "=== THE DRAW, $(clock); head $(git rev-parse HEAD 2>&1); words: $QUERY; added browser words: $(cat "$W/args.txt") ==="
  status
  for parity in 0 1; do
    pname=even; [ "$parity" = 1 ] && pname=odd
    i=0
    for s in $SPANS; do
      i=$((i + 1))
      kind=$(say "$s" | cut -d: -f1); a=$(say "$s" | cut -d: -f2); b=$(say "$s" | cut -d: -f3)
      start=$a; [ $(( (a - parity) % 2 )) -ne 0 ] && start=$((a + 1))
      todo=0; k=$start
      while [ "$k" -lt "$b" ]; do [ -f "$(frame "$k")" ] || todo=$((todo + 1)); k=$((k + 2)); done
      label=$(printf '%s-%02d' "$pname" "$i")
      if [ "$todo" -eq 0 ]; then say "$label ($kind, $a to $b): whole already"; continue; fi
      gb=$(free_gb)
      [ "$gb" -ge "$STOP_GB" ] || die "under $STOP_GB GB free ($gb): nothing more is drawn. Report."
      say "$label ($kind, $a to $b): $todo frames to draw, began $(clock), free disk $gb GB"
      out=$(pass "$label" "$start" "$b" 2 "$W/frames" "$w")
      say "  code|renderer|drawn|draw s|save s|samples|lost|reopened|errors|first error"
      say "  $(say "$out" | cut -c1-400)"
      drawn=$(say "$out" | cut -d'|' -f3)
      [ "$drawn" -ge 1 ] 2>/dev/null || die "$label drew no frame. Its log: $W/log/$label.log. Send its last 40 lines back; fix nothing."
    done
    left=$(( FRAMES / 2 - $(count "$parity") ))
    [ "$left" -eq 0 ] || die "$left $pname frames are still not saved after their passes. Run the same command once more; if they stay missing, report."
    [ "$parity" = 0 ] && checkpoint
  done
  status
  join
}

trap 'end_browser; say "STOPPED by the key, $(clock). The same command goes on where it left."; exit 130' INT TERM
case "$1" in
  check) check ;;
  draw) draw ;;
  join) join ;;
  status) need; status ;;
  *) say "usage: sh tools/mac/film.sh check | draw | join | status"; exit 1 ;;
esac
