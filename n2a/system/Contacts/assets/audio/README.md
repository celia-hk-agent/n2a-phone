# Phone tones

Original generated PCM WAV assets, 16 kHz / mono / 16 bit. No external recording.

- `ringback.wav`: 425 Hz, 1 second on / 4 seconds off, repeated by the caller UI.
- `ringtone.wav`: 660 + 880 Hz, two short pulses per 3-second incoming-ring loop.

The waveform uses a 15 ms fade at each edge to avoid clicks. These are presentation
sounds only: they never enter the speech channel, STT input or playback receipts.
