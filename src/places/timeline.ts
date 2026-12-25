// Seconds and metres, except for the miniature's own local scale.
// Camera path and captions are data. None of the shots need a video file.
export const shots=[
 {title:'The riverbank',seconds:8,lens:51,
  camera:[[.1,1.89,6.15],[-.39,2.29,4.67],[-.9,2.17,1.83]],
  look:[[.04,1.22,-3.93],[1.31,1.01,-4.88],[4.02,.61,-5.64]],line:''},
 {title:'Into the lake',seconds:7,lens:46,
  camera:[[1.7,8.8,-.7],[1.2,12.19,4.2],[.68,16.34,6.88]],
  look:[[1.79,0,-3.31],[1.14,0,-1.69],[.68,0,-.24]],line:''},
 {title:'The camper',seconds:11,lens:49,
  camera:[[-4.83,2.59,10.16],[2.69,3.56,11.44],[8.26,3.49,9.59]],
  look:[[-3.86,1.29,2.96],[-.53,1.43,1.21],[.28,1.4,1.44]],line:'“Be right there, darling!”'}
]
export const lengthSeconds=shots.reduce((n,s)=>n+s.seconds,0)
export const startTime=(idx:number)=>shots.slice(0,idx).reduce((n,s)=>n+s.seconds,0)
export function locate(seconds:number){
 const time=Math.min(lengthSeconds,Math.max(0,seconds))
 let i=0
 while(i+1<shots.length&&startTime(i+1)<=time)i++
 const local=time-startTime(i)
 return {i,time,local,frac:local/shots[i].seconds}
}
