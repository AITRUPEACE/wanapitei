import type {Group} from 'three'
import type {CatFrame} from '../companion.ts'

// Optional, cosmetic companion. The scene owns the root and all visibility changes.
// Replace null with an update function to animate a model attached to root.
export function createCat(_root:Group): ((frame:CatFrame)=>void) | null {
  return null
}
