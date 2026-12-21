import React, { useEffect, useState } from 'react';
import { supabase } from './lib/supabase.js';
import App from './App.jsx';

export default function AuthGate() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) setMessage(error.message);
      setSession(data?.session ?? null);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: name.trim() } }
        });
        if (error) throw error;
        if (data.session) {
          setMessage('Account created. Welcome to UCVERSE!');
        } else {
          setMessage('Account created! Check your email to confirm your account, then sign in.');
          setMode('signin');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (error) {
      setMessage(error.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null);
  }

  if (loading) return <div className="auth-screen"><div className="auth-card"><div className="auth-logo">U</div><h2>Opening your universe…</h2><p>Checking your secure session.</p></div></div>;

  if (!session) return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-logo">U</div>
        <div className="auth-kicker">YOUR WORLD. YOUR PEOPLE.</div>
        <h1>{mode === 'signup' ? 'Create your space.' : 'Welcome back.'}</h1>
        <p className="auth-subtitle">{mode === 'signup' ? 'Join UCVERSE and find your people.' : 'Sign in to step back into your universe.'}</p>
        <form onSubmit={submit} className="auth-form">
          {mode === 'signup' && <label>Your name<input value={name} onChange={e=>setName(e.target.value)} placeholder="What should we call you?" required minLength={2}/></label>}
          <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email"/></label>
          <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters" required minLength={6} autoComplete={mode==='signup'?'new-password':'current-password'}/></label>
          <button className="auth-submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account ↗' : 'Sign in ↗'}</button>
        </form>
        {message && <div className="auth-message" role="status">{message}</div>}
        <div className="auth-switch">{mode === 'signup' ? 'Already have an account?' : 'New to UCVERSE?'} <button onClick={()=>{setMode(mode==='signup'?'signin':'signup');setMessage('')}}>{mode==='signup'?'Sign in':'Create account'}</button></div>
        <div className="auth-foot">✦ A little space for everything that makes you, you.</div>
      </div>
    </div>
  );

  return <><div className="auth-user-bar"><span>Signed in as <b>{session.user.email}</b></span><button onClick={signOut}>Sign out</button></div><App /></>;
}
