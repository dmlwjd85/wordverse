import raw from './data/context-v2.json?raw'
import { installModel } from './index'
import type { Model } from './model'

export const model: Model = JSON.parse(raw)
export const version = model.version
export function enableV2() {
  installModel(model)
}
