// Pure rules for one shared evening. Positions, input duration and inventory live in World.
export type Seat = 0 | 1
export type Pair = readonly [boolean, boolean]
export type Camp = Readonly<{
  phase: 'evening' | 'morning'
  tents: Pair
  wood: Pair
  fireLit: boolean
  supper: boolean
  restVotes: Pair
}>
export type CampEvent =
  | { kind: 'pitch' | 'collect', id: 0 | 1 }
  | { kind: 'ignite' | 'cook' | 'cancelRest' }
  | { kind: 'rest', seat: Seat }

export function newCamp(): Camp {
  return { phase: 'evening', tents: [false,false], wood: [false,false],
    fireLit: false, supper: false, restVotes: [false,false] }
}

export function canRest(camp: Camp): boolean {
  return camp.phase === 'evening' && camp.supper && camp.tents.every(Boolean)
}

function checked(pair: Pair, i: Seat): Pair {
  return i === 0 ? [true,pair[1]] : [pair[0],true]
}

export function applyCamp(camp: Camp, event: CampEvent, availableFish: number):
  { camp: Camp, consumeFish: 0 | 1 } {
  const unchanged = {camp, consumeFish: 0 as const}
  if (camp.phase !== 'evening') return unchanged

  switch (event.kind) {
    case 'pitch':
    case 'collect': {
      const key = event.kind === 'pitch' ? 'tents' : 'wood'
      if (camp[key][event.id] !== false) return unchanged
      return {camp: {...camp, [key]: checked(camp[key],event.id)}, consumeFish: 0}
    }
    case 'ignite':
      if (camp.fireLit || !camp.wood.every(Boolean)) return unchanged
      return {camp: {...camp, fireLit:true}, consumeFish: 0}
    case 'cook':
      if (!camp.fireLit || camp.supper || !Number.isInteger(availableFish) || availableFish < 1)
        return unchanged
      return {camp: {...camp, supper:true}, consumeFish: 1}
    case 'rest': {
      if (!canRest(camp) || camp.restVotes[event.seat] !== false) return unchanged
      const votes = checked(camp.restVotes,event.seat)
      if (!votes.every(Boolean)) return {camp:{...camp,restVotes:votes}, consumeFish: 0}
      return {camp: {...camp, phase:'morning', restVotes:[false,false], fireLit:false}, consumeFish: 0}
    }
    case 'cancelRest':
      if (!camp.restVotes.some(Boolean)) return unchanged
      return {camp: {...camp, restVotes:[false,false]}, consumeFish: 0}
    default:
      return unchanged
  }
}
