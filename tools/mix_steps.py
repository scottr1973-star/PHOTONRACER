"""Bake the shoe contact layers once so phones play a single short sample."""
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly

root = Path(__file__).resolve().parents[1] / "audio/05_footsteps"
out = root / "shoes"
out.mkdir(exist_ok=True)
hz = 44100
t = np.arange(round(.265 * hz)) / hz

def layer(surface, take, start, decay, low, high, attack=.002):
    sr, raw = wavfile.read(root / f"{surface}_step_0{take}.wav")
    assert sr == hz and raw.ndim == 1
    signal = sosfilt(butter(3, [low, high], 'bandpass', fs=hz, output='sos'), raw.astype(float))
    dt = np.maximum(0, t - start)
    shape = (1 - np.exp(-dt / attack)) * np.exp(-dt / decay)
    data = np.interp(dt * hz, np.arange(len(signal)), signal, right=0) * shape
    return data / np.std(data)

for surface, cutoff, scuff in [('concrete', 4000, .34), ('steel', 5900, .26),
                               ('wood_dock', 3200, .41), ('wet_concrete', 5300, .53),
                               ('gravel', 6800, .82)]:
    for i in (1, 2, 3):
        delay = [.065, .049, .079][i-1]
        heel = layer(surface, i, .009, .022, 320, cutoff)
        sole = layer('concrete', i % 3 + 1, delay, .036, 245, 1850, .006)
        rub = layer('gravel', i, delay-.017, .089, 1350, cutoff, .018)
        x = resample_poly(.8*heel + .67*sole + scuff*rub, 1, 2)
        x = np.tanh(.071*x/np.std(x))
        x[-180:] *= np.linspace(1, 0, 180)
        power = abs(np.fft.rfft(x))**2
        bass = power[np.fft.rfftfreq(len(x), 2/hz)<180].sum()/power.sum()
        print(surface, i, f"{bass:.2%} below 180 Hz")
        wavfile.write(out / f"{surface}_step_0{i}.wav", hz//2, (x*32767).astype('<i2'))
