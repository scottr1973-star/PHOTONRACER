"""Pack a black-background portrait turntable for directionalActor.
Example: python tools/turntable.py organizer source.mp4 preview.png
Review new clips for orientation and register sole heights in js/directional.js.
"""
import argparse
import subprocess
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("preset", choices=["neighbor", "organizer"])
parser.add_argument("source", type=Path)
parser.add_argument("output", type=Path)
parser.add_argument("--ffmpeg", default="ffmpeg")
args = parser.parse_args()
if args.output.suffix.lower() != ".png":
    parser.error("Use a new PNG path")
# Omit the overhead gestures in the middle of the organizer clip.
samples = ("fps=4,select='lte(n,1)+between(n,7,11)+eq(n,13)+between(n,30,37)'"
           if args.preset == "organizer" else "fps=2")
subprocess.run([args.ffmpeg, "-n", "-loglevel", "error", "-i", str(args.source),
                "-vf", samples + ",scale=288:512,tile=4x4",
                "-frames:v", "1", str(args.output)], check=True)
if not args.output.is_file():
    parser.error("No frames decoded")
