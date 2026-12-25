// Short, location-bound exchanges. Each tuple is [speaker, text].
// 0 is Mish and 1 is Cris. An offline build may supply a personal script.
export const lines={
 water:[[0,'The river’s right up to the grass this year!']],
 woods:[[1,'Did you hear something in the pines?'],[0,'Something with very little paws, I think.']],
 bass:[[1,'Remember that bass at the foot of the rapids?'],[0,'You mean the one that got bigger every time you told the story?'],[1,'It was a very good fish.']],
 another:[[1,'One more cast, Mish?']],
 flint:[[0,'I can smell the woodsmoke on my sweater already.']],
 dusk:[[1,'Five more minutes out here?'],[0,'Maybe ten.']],
 morning:[[0,'You really did pack the little orange boat.']],
 sail:[[1,'All those years talking about doing this…'],[0,'We’re doing it!']],
 lake:[[0,'Look how still it is out here.']],
 porch:[[0,'Our two chairs are still there.']],
 room:[[1,'I think we left a book open.']]
} as const
