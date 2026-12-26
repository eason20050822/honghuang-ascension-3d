export type SoundName = 'breath' | 'fire' | 'thunder' | 'sword' | 'bell' | 'loot' | 'click'

// D, E, F#, A, B. Each line ends on a long held note or a rest.
const score = [
  293.66, 440, 493.88, 659.26, 587.33, 0, 440, 329.63, 369.99, 493.88, 440, 293.66, 0, 329.63, 369.99, 0, 587.33,
  659.26, 739.99, 880, 739.99, 0, 493.88, 440, 329.63, 369.99, 440, 329.63, 293.66, 0, 0, 0,
]

function makeInstrument(ctx: AudioContext) {
  const input = ctx.createGain()
  const echo = ctx.createDelay(1)
  const feedback = ctx.createGain()
  const damping = ctx.createBiquadFilter()
  const limiter = ctx.createDynamicsCompressor()
  echo.delayTime.value = 0.413
  feedback.gain.value = 0.28
  damping.frequency.value = 2400
  limiter.threshold.value = -14
  limiter.ratio.value = 8
  input.gain.value = 0.65
  input.connect(limiter).connect(ctx.destination)
  input.connect(echo).connect(damping).connect(feedback)
  feedback.connect(echo)
  feedback.connect(limiter)

  const hiss = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const data = hiss.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1

  function voice(
    source: AudioScheduledSourceNode,
    output: AudioNode,
    t: number,
    attack: number,
    duration: number,
    volume: number,
  ) {
    const envelope = ctx.createGain()
    envelope.gain.setValueAtTime(0, t)
    envelope.gain.linearRampToValueAtTime(volume, t + attack)
    envelope.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    output.connect(envelope).connect(input)
    source.onended = () => {
      source.disconnect()
      if (source !== output) output.disconnect()
      envelope.disconnect()
    }
    source.start(t)
    source.stop(t + duration + 0.02)
  }

  function tone(
    t: number,
    hz: number,
    duration: number,
    volume: number,
    end = hz,
    attack = 0.012,
    type: OscillatorType = 'sine',
  ) {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + duration * 0.8)
    voice(osc, osc, t, attack, duration, volume)
  }

  function noise(
    t: number,
    hz: number,
    end: number,
    duration: number,
    volume: number,
    attack = 0.008,
    type: BiquadFilterType = 'bandpass',
  ) {
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    source.buffer = hiss
    filter.type = type
    filter.frequency.setValueAtTime(hz, t)
    filter.frequency.exponentialRampToValueAtTime(end, t + duration * 0.65)
    source.connect(filter)
    voice(source, filter, t, attack, duration, volume)
  }

  let beat = 0
  const playBar = () => {
    if (ctx.state !== 'running') return
    const t = ctx.currentTime + 0.02
    const note = score[beat]!
    if (beat % 4 === 0) {
      const root = beat % 8 ? 110 : 146.83
      tone(t, root, 7, 0.054, root, 1.1)
      tone(t, root * 1.502, 6, 0.031, root * 1.498, 0.85)
    }
    if (note) {
      tone(t, note, 3.1, 0.073, note * 0.998, 0.022)
      tone(t, note * 2.003, 1.2, 0.019)
      tone(t, note * 3, 0.52, 0.009)
      if (beat % 8 === 2) tone(t + 0.62, note * 1.5, 1.55, 0.03)
    }
    beat = (beat + 1) % score.length
  }

  const last = new Map<SoundName, number>()
  function play(name: SoundName) {
    if (ctx.state === 'closed') return
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    const t = ctx.currentTime + 0.005
    if (t - (last.get(name) ?? -1) < (name === 'click' ? 0.04 : 0.09)) return
    last.set(name, t)
    switch (name) {
      case 'click':
        tone(t, 740, 0.16, 0.082, 587, 0.003)
        break
      case 'breath':
        noise(t, 400, 1550, 1.75, 0.18, 0.54)
        tone(t, 146.83, 1.8, 0.15, 293.66, 0.24)
        tone(t + 0.26, 440, 1.85, 0.095, 587.33, 0.2)
        break
      case 'fire':
        noise(t, 920, 160, 2.25, 0.59, 0.25, 'lowpass')
        for (let i = 0; i < 12; i++) {
          noise(t + i * 0.09 + Math.random() * 0.07, 1600 + Math.random() * 4600, 710, 0.09, 0.19, 0.001)
        }
        break
      case 'thunder':
        noise(t, 6900, 190, 0.53, 0.52, 0.003, 'lowpass')
        for (const offset of [0, 0.18, 0.56, 0.91]) {
          noise(t + offset, 360, 60, 2.6, 0.9, 0.05, 'lowpass')
          tone(t + offset, 87, 1.8, 0.31, 28, 0.026, 'triangle')
        }
        break
      case 'sword':
        noise(t, 530, 6500, 0.5, 0.45, 0.09)
        tone(t, 1700, 0.45, 0.075, 370, 0.064, 'triangle')
        tone(t + 0.15, 139, 0.84, 0.34, 45)
        tone(t + 0.16, 2217, 0.93, 0.072)
        break
      case 'bell':
        for (const [ratio, volume, duration] of [
          [1, 0.28, 8],
          [1.004, 0.105, 6],
          [1.5, 0.14, 5.2],
          [2.13, 0.12, 4],
          [2.69, 0.085, 3],
          [4.07, 0.049, 2],
          [5.42, 0.028, 0.95],
        ] as const)
          tone(t, 146.83 * ratio, duration, volume)
        noise(t, 680, 180, 0.25, 0.2)
        break
      case 'loot':
        ;[440, 587.33, 739.99, 880, 1174.66, 1760].forEach((hz, i) => {
          tone(t + i * 0.088, hz, 1.9, 0.115)
          tone(t + i * 0.088, hz * 2.006, 0.81, 0.028)
        })
        break
    }
  }
  const clock = window.setInterval(playBar, 1650)
  void ctx
    .resume()
    .then(playBar)
    .catch(() => {})
  return {
    play,
    close() {
      window.clearInterval(clock)
      input.gain.setTargetAtTime(0, ctx.currentTime, 0.009)
      feedback.gain.setTargetAtTime(0, ctx.currentTime, 0.009)
      window.setTimeout(() => {
        void ctx.close().catch(() => {})
      }, 55)
    },
  }
}

let instrument: ReturnType<typeof makeInstrument> | undefined

/** Enable from a user gesture so mobile browsers can unlock the audio context. */
export function setAudio(on: boolean): void {
  if (!on) {
    instrument?.close()
    instrument = undefined
  } else if (!instrument && typeof AudioContext !== 'undefined') {
    try {
      instrument = makeInstrument(new AudioContext())
    } catch {
      // Private browsing and devices with no available output may reject initialization.
      instrument = undefined
    }
  }
}

export function sound(name: SoundName): void {
  instrument?.play(name)
}
