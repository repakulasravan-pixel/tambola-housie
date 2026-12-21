import {useEffect} from 'react';
import {supabase} from '../lib/supabase';
import {useGameStore,type Room} from '../store/useGameStore';

export function useRoomSync(roomCode:string){
  const setRoom=useGameStore(state=>state.setRoom);
  const setError=useGameStore(state=>state.setError);

  useEffect(()=>{
    if(!roomCode)return;
    const channel=supabase
      .channel(`room:${roomCode}`)
      .on('postgres_changes',{
        event:'*',
        schema:'public',
        table:'rooms',
        filter:`code=eq.${roomCode}`
      },payload=>{
        if(payload.eventType==='DELETE'){
          setRoom(null);
          return;
        }
        const next=payload.new as {state:Room};
        setRoom(next.state);
      })
      .subscribe(status=>{
        if(status==='CHANNEL_ERROR')setError('Realtime connection failed. Reload the room to retry.');
      });

    return ()=>{
      void supabase.removeChannel(channel);
    };
  },[roomCode,setRoom,setError]);
}
