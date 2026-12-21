import {create} from 'zustand';
import {supabase} from '../lib/supabase';
import {generateTicket,type Ticket} from '../utils/tambola';
import {nextNumber} from '../utils/caller';
import {completedPrizes,type Prize} from '../utils/winner';

export type Player={id:string;name:string;tickets:Ticket[];marked:number[][]};
export type Room={code:string;hostId:string;hostName:string;maxPlayers:number;speed:number;voice:'English'|'Telugu'|'Hindi';fullHouseWinners:number;players:Player[];called:number[];started:boolean;paused:boolean;ended:boolean;winners:{name:string;prize:Prize;order:number}[]};

type MutationResult={room:Room;changed:boolean};
type State={
  room:Room|null;
  playerId:string;
  loading:boolean;
  error:string|null;
  setRoom:(room:Room|null)=>void;
  setError:(error:string|null)=>void;
  createRoom:(room:Room)=>Promise<boolean>;
  joinRoom:(code:string,name:string)=>Promise<boolean>;
  loadRoom:(code:string)=>Promise<boolean>;
  sync:()=>Promise<void>;
  startRoom:()=>Promise<boolean>;
  addTicket:()=>Promise<boolean>;
  deleteTicket:(index:number)=>Promise<boolean>;
  markNumber:(ticketIndex:number,number:number)=>Promise<boolean>;
  callNext:()=>Promise<boolean>;
  toggle:(key:'paused'|'ended')=>Promise<boolean>;
  claim:(playerId:string)=>Promise<boolean>;
};

const normalize=(room:Room):Room=>{
  if(!Number.isInteger(room.fullHouseWinners)||room.fullHouseWinners<1)room.fullHouseWinners=1;
  room.players.forEach(player=>{
    if(!player.marked)player.marked=[];
    while(player.marked.length<player.tickets.length)player.marked.push([]);
    if(player.marked.length>player.tickets.length)player.marked.length=player.tickets.length;
  });
  return room;
};

const clone=<T>(value:T):T=>JSON.parse(JSON.stringify(value)) as T;
const errorMessage=(error:unknown)=>error instanceof Error?error.message:'Unable to update the room.';

type RoomRow={room:Room;updatedAt:string};

async function readRoom(code:string):Promise<RoomRow|null>{
  const {data,error}=await supabase
    .from('rooms')
    .select('state,updated_at')
    .eq('code',code)
    .maybeSingle();
  if(error)throw error;
  if(!data)return null;
  return {room:normalize(data.state as Room),updatedAt:data.updated_at};
}

export const useGameStore=create<State>((set,get)=>{
  const mutateRoom=async(code:string,mutator:(room:Room)=>boolean):Promise<MutationResult|null>=>{
    for(let attempt=0;attempt<3;attempt++){
      const row=await readRoom(code);
      if(!row)return null;
      const room=clone(row.room);
      const changed=mutator(room);
      if(!changed)return {room,changed:false};
      const {data,error}=await supabase
        .from('rooms')
        .update({state:room,updated_at:new Date().toISOString()})
        .eq('code',code)
        .eq('updated_at',row.updatedAt)
        .select('updated_at')
        .maybeSingle();
      if(error)throw error;
      if(data)return {room,changed:true};
    }
    throw new Error('Room changed while updating. Please try again.');
  };

  const runMutation=async(mutator:(room:Room)=>boolean):Promise<boolean>=>{
    const room=get().room;
    if(!room)return false;
    try{
      const result=await mutateRoom(room.code,mutator);
      if(result){
        set({room:normalize(result.room),error:null});
        return result.changed;
      }
      return false;
    }catch(error){
      set({error:errorMessage(error)});
      return false;
    }
  };

  return {
    room:null,
    playerId:sessionStorage.getItem('tambola-player')||crypto.randomUUID(),
    loading:false,
    error:null,
    setRoom:room=>set({room:room?normalize(room):null}),
    setError:error=>set({error}),
    createRoom:async room=>{
      set({loading:true,error:null});
      try{
        normalize(room);
        const {error}=await supabase.from('rooms').insert({code:room.code,state:room}).select('code').maybeSingle();
        if(error)throw error;
        sessionStorage.setItem('tambola-player',room.hostId);
        set({room,playerId:room.hostId,loading:false,error:null});
        return true;
      }catch(error){
        set({loading:false,error:errorMessage(error)});
        return false;
      }
    },
    joinRoom:async(code,name)=>{
      set({loading:true,error:null});
      try{
        const id=crypto.randomUUID();
        const result=await mutateRoom(code,room=>{
          if(room.players.length>=room.maxPlayers)return false;
          room.players.push({id,name,tickets:[generateTicket()],marked:[[]]});
          return true;
        });
        if(!result){
          set({loading:false,error:'Room not found.'});
          return false;
        }
        if(!result.changed){
          set({loading:false,error:'This room is full.'});
          return false;
        }
        sessionStorage.setItem('tambola-player',id);
        set({room:normalize(result.room),playerId:id,loading:false,error:null});
        return true;
      }catch(error){
        set({loading:false,error:errorMessage(error)});
        return false;
      }
    },
    loadRoom:async code=>{
      set({loading:true,error:null});
      try{
        const row=await readRoom(code);
        if(!row){
          set({room:null,loading:false,error:'Room not found.'});
          return false;
        }
        set({room:normalize(row.room),loading:false,error:null});
        return true;
      }catch(error){
        set({loading:false,error:errorMessage(error)});
        return false;
      }
    },
    sync:async()=>{
      const room=get().room;
      if(!room)return;
      try{
        const row=await readRoom(room.code);
        set({room:row?normalize(row.room):null,error:null});
      }catch(error){
        set({error:errorMessage(error)});
      }
    },
    startRoom:()=>runMutation(room=>{
      if(room.started)return false;
      room.started=true;
      return true;
    }),
    addTicket:()=>runMutation(room=>{
      const player=room.players.find(item=>item.id===get().playerId);
      if(!player||player.tickets.length>=3)return false;
      player.tickets.push(generateTicket());
      player.marked.push([]);
      return true;
    }),
    deleteTicket:index=>runMutation(room=>{
      const player=room.players.find(item=>item.id===get().playerId);
      if(!player||player.tickets.length<=1||index<0||index>=player.tickets.length)return false;
      player.tickets.splice(index,1);
      player.marked.splice(index,1);
      return true;
    }),
    markNumber:(ticketIndex,number)=>runMutation(room=>{
      if(room.ended||!room.called.includes(number))return false;
      const player=room.players.find(item=>item.id===get().playerId);
      if(!player||ticketIndex<0||ticketIndex>=player.tickets.length||!player.tickets[ticketIndex].flat().includes(number))return false;
      const marks=player.marked[ticketIndex]||[];
      if(marks.includes(number))return false;
      marks.push(number);
      player.marked[ticketIndex]=marks;
      return true;
    }),
    callNext:()=>runMutation(room=>{
      if(room.paused||room.ended)return false;
      const number=nextNumber(room.called);
      if(number)room.called.push(number);
      else room.ended=true;
      return true;
    }),
    toggle:key=>runMutation(room=>{
      if(key==='paused')room.paused=!room.paused;
      else room.ended=!room.ended;
      return true;
    }),
    claim:playerId=>runMutation(room=>{
      if(room.ended)return false;
      const player=room.players.find(item=>item.id===playerId);
      if(!player)return false;
      const won=new Set(room.winners.filter(winner=>winner.name===player.name).map(winner=>winner.prize));
      let changed=false;
      for(let ticketIndex=0;ticketIndex<player.tickets.length;ticketIndex++){
        const marks=player.marked[ticketIndex]||[];
        for(const prize of completedPrizes(player.tickets[ticketIndex],marks)){
          const fullHouseCount=room.winners.filter(winner=>winner.prize==='Full House').length;
          const alreadyWon=prize==='Full House'
            ? fullHouseCount>=room.fullHouseWinners
            : room.winners.some(winner=>winner.prize===prize);
          if(!won.has(prize)&&!alreadyWon){
            room.winners.push({name:player.name,prize,order:room.winners.length+1});
            won.add(prize);
            changed=true;
            if(prize==='Full House'&&fullHouseCount+1>=room.fullHouseWinners)room.ended=true;
          }
        }
      }
      return changed;
    })
  };
});
