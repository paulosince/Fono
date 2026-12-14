// Completion is monotonic; last opened story uses server acceptance order.
// The server must deduplicate operation IDs before applying this function.
export function mergeProgress(previous,operation){
 const solved=[...new Set([...(previous?.solved||[]),...operation.payload.solved])];
 return {solved,last:operation.payload.last??previous?.last??null};
}
