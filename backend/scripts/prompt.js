import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'

// Asks questions in the terminal. Hidden answers are not shown while typing.
export function createPrompt() {
  let muted = false
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!muted) process.stdout.write(chunk, encoding)
      done()
    },
  })
  const rl = createInterface({ input: process.stdin, output, terminal: true })
  return {
    ask: async (label) => (await rl.question(`${label}: `)).trim(),
    async askHidden(label) {
      const answer = rl.question(`${label}: `)
      muted = true
      const value = await answer
      muted = false
      process.stdout.write('\n')
      return value
    },
    close: () => rl.close(),
  }
}
