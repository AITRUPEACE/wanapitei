import type {PerspectiveCamera} from 'three'

// The river shot fades into the playable set at this tick. The simulation owns skip and timing.
export const riverCut = 124
export function arrivalCamera(camera:PerspectiveCamera, tick:number) {
  const u=.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,tick/riverCut)))
  camera.position.set(.1-.39*u,1.93+u*.83,6.15-u*1.22)
  camera.lookAt(.05+u*.9,1.19,-4.18)
}
