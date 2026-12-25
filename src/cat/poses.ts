// Body shapes as plain numbers. The rig eases between them, so any pose can follow any other.
// Angles are radians in cat space. `e` is elevation, `a` turns left. Lengths are metres.
export const stand = {
  hip:.252, reach:0, side:0,       // hip height, then where the middle of the back sits
  e0:.05, e1:-.02, a0:0, a1:0,     // the spine at the hips and at the shoulders
  roll0:0, roll1:0,
  neck:.86, turn:0, nod:.16, tilt:0,
  fx:.056, fz:.142, fy:0, fs:0,    // front paws. Half spread, forward, lift, shift
  hx:.062, hz:-.148, hy:0, hs:0,   // hind paws
  heel:1.12, knee:.12, flop:0,     // hock angle, knees out, loose front paws
  t0:.75, t1:1.0, hook:.5,         // tail elevation from root to tip, and a crook at the end
  w0:0, w1:0, wag:.16, beat:2.1,   // sideways sweep, then the lazy swing on top
  ear:.35, lid:-.04, brow:-.05, smile:0, pupil:.7, yawn:0
}
export type Pose = typeof stand
export const channels = Object.keys(stand) as (keyof Pose)[]
const pose = (change:Partial<Pose>, from=stand):Pose=>({...from,...change})
const curl = pose({hip:.079,side:0,reach:0,e0:-.02,e1:-.05,a0:-1.25,a1:1.35,roll0:.42,roll1:.5,
  neck:0,turn:1.05,nod:-.12,tilt:.26,fx:.026,fz:.05,fs:.1,hx:.034,hz:.0,hs:.06,heel:.04,knee:.3,
  t0:-.9,t1:.05,hook:0,w0:.1,w1:-2.35,wag:.02,beat:.6,ear:0,lid:1,brow:0,smile:.4})

export const poses = {
  stand, curl,
  // Still curled up, but the head has come up to see what the splashing is about.
  rouse:pose({neck:.95,turn:.7,nod:.1,tilt:.06,roll1:.3,ear:.7,lid:.12,smile:.1,wag:.05},curl),
  walk:pose({t0:1.15,t1:1.5,hook:1.1,wag:.13,beat:3.4,ear:.4}),
  creep:pose({hip:.205,e0:-.06,e1:-.10,neck:.42,nod:.1,heel:.95,t0:.02,t1:-.1,hook:.3,wag:.1,beat:1.4,ear:.75,pupil:1,brow:.1}),
  // Haunches up, chin low, everything pointed at the fish.
  hunt:pose({hip:.178,e0:-.16,e1:-.20,reach:-.01,fz:.165,hz:-.118,hx:.074,neck:.42,nod:.12,heel:.86,
    t0:.1,t1:.35,hook:.5,wag:.5,beat:7.2,ear:1,pupil:1.2,brow:.14}),
  sit:pose({hip:.09,reach:-.004,e0:.52,e1:.94,fz:.128,fx:.036,hz:.018,hx:.094,heel:.1,knee:.5,
    neck:1.05,t0:-.7,t1:0,hook:.2,w0:-1.2,w1:-4.1,wag:.1,beat:1.2}),
  loaf:pose({hip:.092,e0:.06,e1:.10,fz:.262,fx:.047,hz:-.045,hx:.1,heel:.06,knee:.62,
    neck:.86,nod:.1,t0:-1.0,t1:0,hook:.1,w0:-.9,w1:-3.5,wag:.07,beat:.9,ear:.2,lid:.22,smile:.2}),
  // The long front-down stretch after a nap.
  bow:pose({hip:.262,reach:.03,e0:-.3,e1:-.62,fz:.345,fx:.066,hz:-.12,hx:.07,heel:1.2,
    neck:.5,nod:.34,t0:1.05,t1:1.95,hook:.6,wag:.08,beat:2.2,ear:-.3,lid:.94,smile:.7}),
  // Chin down over a morsel.
  nibble:pose({hip:.215,e0:-.22,e1:-.42,fz:.118,hz:-.15,neck:-.25,nod:-.62,heel:1.0,
    t0:.1,t1:.2,hook:.3,wag:.14,beat:1.8,ear:.1,lid:.45,smile:.3}),
  // Up on the hind legs for a better look.
  meerkat:pose({hip:.2,reach:.03,e0:1.2,e1:1.34,fz:.15,fy:.33,fx:.038,hz:.06,hx:.082,heel:.2,knee:.35,flop:1,
    neck:1.2,nod:.5,t0:-.35,t1:-.02,hook:.4,w0:0,w1:.2,wag:.12,beat:3,ear:1,pupil:1.25,brow:-.12})
} satisfies Record<string,Pose>
export type PoseName = keyof typeof poses
