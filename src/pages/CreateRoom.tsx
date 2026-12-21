import {useState,type FormEvent} from 'react';
import {useNavigate} from 'react-router-dom';
import {useGameStore,type Room} from '../store/useGameStore';
import {generateTicket} from '../utils/tambola';

export default function CreateRoom(){
  const [name,setName]=useState('');
  const [max,setMax]=useState(25);
  const [speed,setSpeed]=useState(8);
  const [voice,setVoice]=useState<'English'|'Telugu'|'Hindi'>('English');
  const [fullHouseWinners,setFullHouseWinners]=useState(1);
  const [submitting,setSubmitting]=useState(false);
  const create=useGameStore(state=>state.createRoom);
  const error=useGameStore(state=>state.error);
  const nav=useNavigate();

  async function submit(event:FormEvent){
    event.preventDefault();
    if(!name.trim())return;
    setSubmitting(true);
    const code=`TAMBOLA-${Math.floor(1000+Math.random()*9000)}`;
    const hostId=crypto.randomUUID();
    const room:Room={
      code,
      hostId,
      hostName:name.trim(),
      maxPlayers:max,
      speed,
      voice,
      fullHouseWinners,
      players:[{id:hostId,name:name.trim(),tickets:[generateTicket()],marked:[[]]}],
      called:[],
      started:false,
      paused:false,
      ended:false,
      winners:[]
    };
    const created=await create(room);
    setSubmitting(false);
    if(created)nav(`/game/${code}`);
  }

  return <div className="mx-auto max-w-xl card p-6 sm:p-8">
    <h1 className="text-3xl font-black text-red-900">Create a Room 🪔</h1>
    <p className="mb-6 mt-2 text-amber-800">Set up your family game.</p>
    <form className="space-y-5" onSubmit={submit}>
      <label className="block"><span className="label">Host Name / మీ పేరు</span><input className="field" value={name} onChange={event=>setName(event.target.value)} placeholder="Enter your name" required maxLength={24}/></label>
      <label className="block"><span className="label">Maximum Players</span><select className="field" value={max} onChange={event=>setMax(+event.target.value)}>{[10,25,50].map(number=><option key={number} value={number}>{number} players</option>)}</select></label>
      <label className="block"><span className="label">Ticket Price</span><div className="rounded-xl bg-green-50 p-3 font-bold text-green-800">Free / Fun only — no real money</div></label>
      <label className="block"><span className="label">Game Speed</span><select className="field" value={speed} onChange={event=>setSpeed(+event.target.value)}><option value={15}>Slow (15 sec)</option><option value={8}>Medium (8 sec)</option><option value={5}>Fast (5 sec)</option></select></label>
      <label className="block"><span className="label">Voice Caller</span><select className="field" value={voice} onChange={event=>setVoice(event.target.value as 'English'|'Telugu'|'Hindi')}>{['English','Telugu','Hindi'].map(value=><option key={value} value={value}>{value}</option>)}</select></label>
      <label className="block"><span className="label">Full House Winners</span><select className="field" value={fullHouseWinners} onChange={event=>setFullHouseWinners(+event.target.value)}>{[1,2,3,4,5].map(number=><option key={number} value={number}>{number} {number===1?'winner':'winners'}</option>)}</select><p className="mt-1 text-xs text-amber-800">The game ends after this many players complete Full House.</p></label>
      {error&&<p className="rounded-lg bg-red-50 p-3 text-sm font-bold text-red-800" role="alert">{error}</p>}
      <button className="btn primary w-full" type="submit" disabled={submitting}>{submitting?'Creating...':'Create Room'}</button>
    </form>
  </div>;
}
