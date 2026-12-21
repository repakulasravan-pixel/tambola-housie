export type Ticket = number[][];
const ranges = Array.from({length:9},(_,i)=>[i===0?1:i*10, i===8?90:i*10+9] as const);
export function generateTicket(): Ticket {
  for(let attempt=0;attempt<500;attempt++){
    const cols:number[][]=Array.from({length:9},()=>[]);
    const counts=Array(9).fill(1); let extra=6;
    while(extra>0){const c=Math.floor(Math.random()*9);if(counts[c]<3){counts[c]++;extra--;}}
    for(let c=0;c<9;c++){const [lo,hi]=ranges[c];const pool=Array.from({length:hi-lo+1},(_,i)=>lo+i).sort(()=>Math.random()-.5);cols[c]=pool.slice(0,counts[c]).sort((a,b)=>a-b)}
    const rows=Array.from({length:3},()=>Array(9).fill(0));
    const colRows=cols.map((nums)=>nums.map(()=>-1));
    // Assign each column's values to distinct rows, then ensure each row has exactly five.
    const rowCounts=[0,0,0];
    const order=Array.from({length:9},(_,i)=>i).sort((a,b)=>counts[b]-counts[a]);
    let ok=true;
    for(const c of order){const available=[0,1,2].filter(r=>rowCounts[r]<5).sort(()=>Math.random()-.5);if(available.length<counts[c]){ok=false;break;}const chosen=available.slice(0,counts[c]);chosen.forEach((r,j)=>{rows[r][c]=cols[c][j];rowCounts[r]++})}
    if(ok&&rowCounts.every(n=>n===5))return rows;
  }
  // Reliable fallback: construct a valid 5-per-row pattern by cyclic assignment.
  const rows=Array.from({length:3},()=>Array(9).fill(0));
  for(let c=0;c<9;c++){const [lo,hi]=ranges[c];const pool=Array.from({length:hi-lo+1},(_,i)=>lo+i).sort(()=>Math.random()-.5);const rowIds=[0,1,2].filter(r=>((r*3+c)%5)<3);const need=Math.min(3,rowIds.length);rowIds.slice(0,need).forEach((r,j)=>rows[r][c]=pool[j]);}
  // Regenerate until a valid row/column distribution is obtained.
  return generateTicketSafe();
}
function generateTicketSafe():Ticket{while(true){const rows=Array.from({length:3},()=>Array(9).fill(0));const rowLeft=[5,5,5];const colLeft=Array(9).fill(0);for(let c=0;c<9;c++){const n=Math.min(3,Math.max(1,Math.floor(Math.random()*3)+1));colLeft[c]=n;}if(colLeft.reduce((a,b)=>a+b,0)!==15)continue;const slots:number[]=[];for(let c=0;c<9;c++)for(let j=0;j<colLeft[c];j++)slots.push(c);slots.sort(()=>Math.random()-.5);let valid=true;for(const c of slots){const candidates=[0,1,2].filter(r=>rowLeft[r]>0&&rows[r][c]===0).sort(()=>Math.random()-.5);if(!candidates.length){valid=false;break;}const r=candidates[0];rows[r][c]=-1;rowLeft[r]--;}if(!valid||rowLeft.some(x=>x))continue;for(let c=0;c<9;c++){const [lo,hi]=ranges[c];const nums=Array.from({length:hi-lo+1},(_,i)=>lo+i).sort(()=>Math.random()-.5).slice(0,colLeft[c]).sort((a,b)=>a-b);let k=0;for(let r=0;r<3;r++)if(rows[r][c]===-1)rows[r][c]=nums[k++];}return rows;}}
export function ticketNumbers(ticket:Ticket){return ticket.flat().filter((n)=>n>0)}
