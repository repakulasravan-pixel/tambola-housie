import {useState,type FormEvent} from 'react';
import {useNavigate,useParams} from 'react-router-dom';
import {useGameStore} from '../store/useGameStore';

export default function JoinRoom(){
  const {roomCode}=useParams();
  const [code,setCode]=useState(roomCode||'');
  const [name,setName]=useState('');
  const [submitting,setSubmitting]=useState(false);
  const join=useGameStore(state=>state.joinRoom);
  const error=useGameStore(state=>state.error);
  const nav=useNavigate();

  async function submit(event:FormEvent){
    event.preventDefault();
    const normalized=code.trim().toUpperCase();
    if(!normalized||!name.trim())return;
    setSubmitting(true);
    const joined=await join(normalized,name.trim());
    setSubmitting(false);
    if(joined)nav(`/game/${normalized}`);
  }

  return <div className="mx-auto max-w-md card p-6 sm:p-8">
    <h1 className="text-3xl font-black text-red-900">Join the Fun 🎟️</h1>
    <form className="mt-6 space-y-4" onSubmit={submit}>
      <label className="block"><span className="label">Room Code</span><input className="field uppercase" value={code} onChange={event=>setCode(event.target.value)} placeholder="TAMBOLA-1234" required/></label>
      <label className="block"><span className="label">Player Name / పేరు</span><input className="field" value={name} onChange={event=>setName(event.target.value)} placeholder="Your name" required maxLength={24}/></label>
      {error&&<p className="rounded-lg bg-red-50 p-3 text-sm font-bold text-red-800" role="alert">{error}</p>}
      <button className="btn primary w-full" disabled={submitting}>{submitting?'Joining...':'Join Room →'}</button>
    </form>
    <p className="mt-4 text-xs text-amber-800">Rooms are shared through Supabase and work across browsers and devices.</p>
  </div>;
}
