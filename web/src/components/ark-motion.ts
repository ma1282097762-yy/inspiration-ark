// Distances and wave heights are fractions of the uncropped ocean plate.
export const waveNumbers = [8.6, 15.2, 26.1]
export const waveHeights = [.037, .017, .008]
const frequencies = [.78, 1.34, 1.97]
const offsets = [.7, -1.1, 2.4]
const stern = .48
const midship = .69
const bow = .93
const step = 1 / 90

export class ArkMotion {
  time = -18
  phases = [0, 0, 0]
  pitch = 0
  heave = 0
  sprayAge = 10
  sprayForce = 0
  private pitchSpeed = 0
  private heaveSpeed = 0
  private remainder = 0
  private lastContact = 0

  constructor() {
    // Enter an established sea state without a start-up jolt.
    while (this.time < 0) this.integrate()
  }

  private waterAt(x: number) {
    return waveHeights.reduce((height, amplitude, i) =>
      height + amplitude * Math.sin(waveNumbers[i] * (x - bow) + this.phases[i]), 0)
  }

  private integrate() {
    this.time += step
    for (let i = 0; i < 3; i++) this.phases[i] = this.time * frequencies[i] + offsets[i]
    const aftWater = this.waterAt(stern)
    const bowWater = this.waterAt(bow)
    const centerWater = this.waterAt(midship)
    // Fore/aft draft difference creates a pitching moment. The broader
    // midsection carries most of the displacement and damps vertical motion.
    const targetPitch = (bowWater - aftWater) * .48
    const targetHeave = (aftWater + 4 * centerWater + bowWater) / 6 * .52
    this.pitchSpeed += ((targetPitch - this.pitch) * 2.8 - 2.6 * this.pitchSpeed) * step
    this.heaveSpeed += ((targetHeave - this.heave) * 1.45 - 2.15 * this.heaveSpeed) * step
    this.pitch += this.pitchSpeed * step
    this.heave += this.heaveSpeed * step

    // Emit spray as the *relative* waterline crosses the bow on a rising sea.
    const contact = bowWater - this.heave / 2.1 - this.pitch * .79
    this.sprayAge += step
    if (contact > .010 && this.lastContact <= .010 && this.sprayAge > 1.7) {
      const closingSpeed = (contact - this.lastContact) / step
      this.sprayForce = Math.min(1, .33 + closingSpeed * 12)
      this.sprayAge = 0
    }
    this.lastContact = contact
  }

  advance(seconds: number) {
    this.remainder += Math.min(seconds, .15)
    while (this.remainder >= step) {
      this.integrate()
      this.remainder -= step
    }
  }
}
