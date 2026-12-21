import {useEffect,useMemo,useRef,useState} from 'react';
import {useNavigate,useParams} from 'react-router-dom';
import {AnimatePresence,motion} from 'framer-motion';
import confetti from 'canvas-confetti';
import {useGameStore} from '../store/useGameStore';
import {announceNumber} from '../utils/caller';
import TicketView from '../components/TicketView';
import {completedPrizes} from '../utils/winner';
import {useRoomSync} from '../hooks/useRoomSync';

export default function Game(){
  const {roomCode=''}=useParams();
  const room=useGameStore(state=>state.room);
  const playerId=useGameStore(state=>state.playerId);
  const loading=useGameStore(state=>state.loading);
  const error=useGameStore(state=>state.error);
  const loadRoom=useGameStore(state=>state.loadRoom);
  const startRoom=useGameStore(state=>state.startRoom);
  const callNext=useGameStore(state=>state.callNext);
  const toggle=useGameStore(state=>state.toggle);
  const claim=useGameStore(state=>state.claim);
  const addTicket=useGameStore(state=>state.addTicket);
  const deleteTicket=useGameStore(state=>state.deleteTicket);
  const markNumber=useGameStore(state=>state.markNumber);
  const nav=useNavigate();
  const [auto,setAuto]=useState(false);
  const [announcement,setAnnouncement]=useState('');
  const announcedWinner=useRef<string|null>(null);
  useRoomSync(roomCode);

  useEffect(()=>{
    if(!room||room.code!==roomCode)void loadRoom(roomCode);
  },[room,roomCode,loadRoom]);

  const isHost=room?.hostId===playerId;
  const player=room?.players.find(item=>item.id===playerId);
  const current=room&&room.called.length?room.called[room.called.length-1]:undefined;
  const called=room?.called||[];

  useEffect(()=>{
    if(!auto||!isHost||!room?.started||room.paused||room.ended)return;
    const timer=setInterval(()=>{void callNext()},room.speed*1000);
    return ()=>clearInterval(timer);
  },[auto,isHost,room?.started,room?.paused,room?.ended,room?.speed,callNext]);

  useEffect(()=>{
    if(current===undefined||!room)return;
    announceNumber(current,room.voice);
    const repeatTimer=setTimeout(()=>announceNumber(current,room.voice),2000);
    return ()=>clearTimeout(repeatTimer);
  },[current,room?.code,room?.voice]);

  useEffect(()=>{
    if(room?.winners.length){
      const winner=room.winners[room.winners.length-1];
      const winnerKey=`${room.code}:${winner.name}:${winner.prize}:${winner.order}`;
      if(announcedWinner.current===winnerKey)return;
      announcedWinner.current=winnerKey;
      confetti({particleCount:100,spread:70,origin:{y:.65}});
      if('speechSynthesis'in window){
        window.speechSynthesis.cancel();
        const message=new SpeechSynthesisUtterance(`${winner.name} completed ${winner.prize}`);
        window.speechSynthesis.speak(message);
      }
    }
  },[room?.code,room?.winners]);

  const available=useMemo(()=>{
    if(!player||!room)return [];
    const reached=player.tickets.flatMap((ticket,index)=>completedPrizes(ticket,player.marked?.[index]||[]).map(prize=>({index,prize})));
    const fullHouseCount=room.winners.filter(winner=>winner.prize==='Full House').length;
    const unclaimed=reached.filter(({prize})=>{
      if(prize==='Full House'){
        return fullHouseCount<room.fullHouseWinners&&!room.winners.some(winner=>winner.name===player.name&&winner.prize===prize);
      }
      return !room.winners.some(winner=>winner.prize===prize);
    });
    return unclaimed.filter((item,index,list)=>list.findIndex(candidate=>candidate.prize===item.prize)===index);
  },[player,room]);

  useEffect(()=>{
    if(player&&player.tickets.length===0)void addTicket();
  },[player?.tickets.length,addTicket]);

  if(loading&&!room)return <div className="card p-8 text-center">Loading room...</div>;
  if(!room)return <div className="card p-8 text-center">{error||'Room not found.'}<button className="btn primary ml-3" onClick={()=>nav('/')}>Home</button></div>;
  const shareRoomCode=room.code;

  function share(){
    const link=`${location.origin}/join/${shareRoomCode}`;
    void navigator.clipboard?.writeText(link);
    window.open(`https://wa.me/?text=${encodeURIComponent(`Join Tambola room ${shareRoomCode}: ${link}`)}`,'_blank');
  }

  async function announceMilestone(){
    if(!player){
      setAnnouncement('Unable to announce. Player not found.');
      return;
    }
    if(!available.length){
      setAnnouncement('No milestone reached yet. Complete a valid Tambola milestone before announcing.');
      return;
    }
    const prizes=[...new Set(available.map(item=>item.prize))];
    const claimed=await claim(playerId);
    setAnnouncement(claimed?`Announced: ${prizes.join(', ')}`:'Another player already won this milestone.');
  }

  return <div className="mx-auto max-w-5xl space-y-5">
    {error&&<p className="rounded-lg bg-red-50 p-3 text-sm font-bold text-red-800" role="alert">{error}</p>}
    {room.ended&&<div className="card border-2 border-green-500 p-5 text-center">
      <h2 className="text-2xl font-black text-green-800">Game Complete — Results</h2>
      <p className="mt-1 text-sm text-amber-800">{room.winners.filter(winner=>winner.prize==='Full House').length>=room.fullHouseWinners?'The configured Full House winner limit has been reached.':'The host ended the game.'}</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">{room.winners.map(winner=><div className="rounded-xl bg-green-50 p-3" key={`${winner.name}-${winner.prize}-${winner.order}`}><strong>{winner.name}</strong> — {winner.prize}</div>)}</div>
    </div>}
    <div className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-bold uppercase text-red-700">Room</p><h1 className="text-2xl font-black text-red-900">{room.code}</h1></div>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={share}>Share</button>
          {isHost&&!room.started&&<button className="btn primary" onClick={()=>void startRoom()}>Start Game</button>}
          <button className="btn" onClick={()=>nav('/')}>Leave</button>
        </div>
      </div>
    </div>
    {isHost&&room.started&&!room.ended&&<div className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-bold text-amber-800">Host Controls</p><p className="text-sm">Next number: {room.called.length?room.called[room.called.length-1]:'Not started'}</p></div>
        <div className="flex gap-2">
          <button className="btn" onClick={()=>void toggle('paused')}>{room.paused?'Resume':'Pause'}</button>
          <button className="btn" onClick={()=>void toggle('ended')}>End Game</button>
          <button className="btn primary" onClick={()=>void callNext()}>Call Next</button>
        </div>
      </div>
    </div>}
    <div className="grid gap-5 lg:grid-cols-[minmax(180px,220px)_minmax(420px,1fr)_minmax(320px,360px)]">
      <div className="contents">
        <div className="card p-5 lg:col-start-2 lg:row-start-1">
          <div className="flex items-center justify-between"><h2 className="text-xl font-black text-red-900">Called Numbers</h2><span className="rounded-full bg-red-100 px-3 py-1 text-sm font-bold text-red-800">{called.length}/90</span></div>
          <div className="mt-4 grid grid-cols-10 gap-1 sm:gap-2">{Array.from({length:90},(_,index)=>index+1).map(number=>{
            const on=called.includes(number);
            return <button key={number} className={`aspect-square rounded-full text-xs font-bold sm:text-sm ${on?'bg-red-600 text-white':'bg-amber-50 text-amber-900'}`}>{number}</button>;
          })}</div>
        </div>
        {player&&<div className="space-y-4 lg:col-start-3 lg:row-start-1">{player.tickets.map((ticket,index)=><div className="card p-4" key={index}>
          <TicketView ticket={ticket} called={player.marked?.[index]||[]} onToggle={number=>void markNumber(index,number)}/>
          <div className="mt-3 flex gap-2">
            {player.tickets.length>1&&<button className="btn flex-1" onClick={()=>void deleteTicket(index)}>Delete Ticket</button>}
            <button className="btn flex-1" onClick={()=>void addTicket()} disabled={player.tickets.length>=3}>Add Ticket</button>
          </div>
        </div>)}</div>}
      </div>
      {!room.ended&&<button className="btn primary mt-3 w-full" onClick={announceMilestone}>Announce Milestone</button>}
      {announcement&&<p className="mt-2 rounded-lg bg-amber-50 p-2 text-center text-sm font-bold text-amber-900" role="status">{announcement}</p>}
      <aside className="space-y-4 lg:col-start-1 lg:row-start-1">
        <div className="card p-4"><h2 className="font-black text-red-900">Winners</h2>{room.winners.length?room.winners.map(winner=><div className="mt-2 rounded-xl bg-green-50 p-3 text-sm" key={`${winner.name}-${winner.prize}-${winner.order}`}><strong>{winner.name}</strong> — {winner.prize}</div>):<p className="mt-2 text-sm text-amber-800">No wins yet.</p>}</div>
        <div className="card p-4"><h2 className="font-black text-red-900">Players</h2>{room.players.map(playerItem=><div className="mt-2 text-sm" key={playerItem.id}><strong>{playerItem.name}</strong>{playerItem.id===room.hostId&&' (Host)'}</div>)}</div>
      </aside>
    </div>
    <AnimatePresence>{auto&&<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed bottom-4 right-4 rounded-xl bg-red-700 px-4 py-2 text-sm font-bold text-white">Auto caller</motion.div>}</AnimatePresence>
  </div>;
}
