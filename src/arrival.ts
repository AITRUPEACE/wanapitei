import type {PerspectiveCamera} from 'three'

// The river shot fades into the playable set at this tick. The simulation owns skip and timing.
export const riverCut = 124
export function arrivalCamera(camera:PerspectiveCamera, tick:number) {
  const u=.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,tick/riverCut)))
  camera.position.set(-2.22+.08*u,1.34+u*.51,-3.67+.36*u)
  camera.lookAt(-1.57+u*.42,.68+u*.2,9.1)
}
