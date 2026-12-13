import { factorialExperiment, type Rules } from './engine'
import { stressTest } from './stress'
self.onmessage = ({ data }: MessageEvent<{ rules: Rules; kind: 'stress' | 'factorial' }>) => {
  self.postMessage(data.kind === 'stress' ? stressTest(data.rules) : factorialExperiment(data.rules, 100))
}
