# Turns one recorded narration line into the lesson's clip: voice/<hash>.m4a. One recording per line, never a batch
# that is cut apart later (cutting batches clipped the first or last syllable of about a third of the lines).
# Keeps the whole sentence: trims only true silence (below -50 dB) at the edges, then adds 0.15 s before and 0.35 s
# after, with tiny fades so nothing clicks. Usage: python3 tools/voice-line.py <in.mp3> <out.m4a>
import subprocess, sys
src, out = sys.argv[1], sys.argv[2]
af = ('silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,'
      'areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08,areverse,'
      'afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse,adelay=150|150,apad=pad_dur=0.35')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', af, '-ac', '1', '-ar', '44100', '-c:a', 'aac', '-b:a', '96k', out], check=True)
