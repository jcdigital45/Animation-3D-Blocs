"""Outils communs : lecture audio, ffmpeg."""
import shutil, subprocess, wave
import numpy as np
def ffmpeg():
    try:
        import imageio_ffmpeg; return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception: return shutil.which("ffmpeg") or "ffmpeg"
def lire_audio(chemin, sr):
    brut = subprocess.run([ffmpeg(), "-v", "error", "-i", chemin, "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(brut, np.int16).astype(np.float32) / 32768
def ecrire_wav(chemin, x, sr):
    with wave.open(chemin, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
