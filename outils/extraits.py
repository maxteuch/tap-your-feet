"""Extrait de 14 s du refrain de chaque morceau (musiques/<id>/extrait.mp3) + durées dans liste.json."""
import json, pathlib, subprocess, sys
R = pathlib.Path(__file__).resolve().parent.parent/"musiques"
for p in sorted(R.glob("*/partition.json")):
    d = json.loads(p.read_text()); b = d["bannieres"]
    i = next(k for k, x in enumerate(b) if x[1] == "Quick feet!")          # le refrain suit la première montée
    t = b[i+1][0]-240/d["bpm"]/4                                           # un temps avant l'explosion
    subprocess.run(["ffmpeg","-v","error","-y","-ss",f"{t:.3f}","-t","14","-i",str(p.parent/"audio.mp3"),"-af","afade=t=in:d=0.12,afade=t=out:st=12.4:d=1.6","-ac","2","-b:a","96k",str(p.parent/"extrait.mp3")], check=True)
