import { factorialExperiment, type Rules } from './engine'
self.onmessage = (event: MessageEvent<Rules>) => {
  self.postMessage(factorialExperiment(event.data, 100))
}
