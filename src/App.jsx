import React, { useEffect, useState } from 'react';
import { supabase } from './lib/supabase.js';
import './chat.css';

const people = [
  { name: 'Aarav Mehta', handle: '@aaravm', initials: 'AM', color: 'lavender', note: 'Building something new ✨', online: true },
  { name: 'Kiara Shah', handle: '@kiarashah', initials: 'KS', color: 'peach', note: 'Collecting little moments 🌷', online: true },
  { name: 'Reyansh', handle: '@rey.exe', initials: 'R', color: 'blue', note: 'Late night playlists 🎧', online: false },
];
const initialPosts = [
  { id: 1, name: 'Kiara Shah', handle: '@kiarashah', initials: 'KS', color: 'peach', time: '12 min ago', text: 'Somewhere between the sunset and my favourite song. That’s my kind of peace. 🌅', tag: '#littlemoments', likes: 248, comments: 32 },
  { id: 2, name: 'Aarav Mehta', handle: '@aaravm', initials: 'AM', color: 'lavender', time: '38 min ago', text: 'Reminder: you’re allowed to grow at your own pace. No race, no rush. ✨', tag: '#mindset', likes: 186, comments: 19 },
];
const initialChats = [{ id: 1, name: 'UCVERSE Global Chat', initials: 'U', color: 'lavender', online: true, messages: [] }];
function Avatar({ initials, color = 'blue', small = false }) { return <div className={`avatar ${color} ${small ? 'small' : ''}`}>{initials}</div>; }
function App() {
  const [active, setActive] = useState('Home');
  const [posts, setPosts] = useState(initialPosts);
  const [draft, setDraft] = useState('');
  const [liked, setLiked] = useState([]);
  const [following, setFollowing] = useState([]);
  const [chats, setChats] = useState(initialChats);
  const [chatId, setChatId] = useState(1);
  const [messageDraft, setMessageDraft] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [chatLoading, setChatLoading] = useState(true);
  const [chatError, setChatError] = useState('');
  const [joined, setJoined] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [notice, setNotice] = useState('');
  const [showComments, setShowComments] = useState([]);
  const [commentDraft, setCommentDraft] = useState({});
  const [newCommunity, setNewCommunity] = useState('');
  const currentChat = chats.find(c => c.id === chatId) || chats[0];
  useEffect(() => {
    let channel;
    let alive = true;
    async function connectChat() {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData?.user) {
        if (alive) { setChatError('Please sign in again to use live chat.'); setChatLoading(false); }
        return;
      }
      const user = userData.user;
      if (alive) setCurrentUser(user);
      const { data, error } = await supabase.from('chat_messages')
        .select('id, sender_id, sender_name, body, created_at')
        .order('created_at', { ascending: true }).limit(100);
      if (error) {
        if (alive) { setChatError(error.message); setChatLoading(false); }
        return;
      }
      if (alive) {
        setChats([{ id: 1, name: 'UCVERSE Global Chat', initials: 'U', color: 'lavender', online: true,
          messages: (data || []).map(row => ({ id: row.id, from: row.sender_id === user.id ? 'me' : 'them', text: row.body, sender_name: row.sender_name, created_at: row.created_at })) }]);
        setChatLoading(false);
      }
      channel = supabase.channel('ucverse-global-chat')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, payload => {
          const row = payload.new;
          if (!alive) return;
          setChats(previous => previous.map(chat => chat.id !== 1 ? chat : ({
            ...chat,
            messages: chat.messages.some(message => message.id === row.id) ? chat.messages :
              [...chat.messages, { id: row.id, from: row.sender_id === user.id ? 'me' : 'them', text: row.body, sender_name: row.sender_name, created_at: row.created_at }]
          })));
        }).subscribe();
    }
    connectChat();
    return () => { alive = false; if (channel) supabase.removeChannel(channel); };
  }, []);
  const publish = () => {
    if (!draft.trim()) return;
    setPosts([{ id: Date.now(), name: 'You', handle: '@you', initials: 'U', color: 'blue', time: 'Just now', text: draft.trim(), tag: '#myucverse', likes: 0, comments: 0 }, ...posts]);
    setDraft('');
  };
  const sendMessage = async () => {
    const body = messageDraft.trim();
    if (!body || !currentUser) return;
    setChatError('');
    const senderName = currentUser.user_metadata?.display_name || currentUser.email?.split('@')[0] || 'Member';
    const { error } = await supabase.from('chat_messages').insert({
      sender_id: currentUser.id, sender_name: senderName, body
    });
    if (error) { setChatError(error.message); return; }
    setMessageDraft('');
  };
  const nav = [['⌂','Home'],['◎','Explore'],['▤','Communities'],['▣','Messages'],['♫','Music'],['◉','Reels'],['♟','Games'],['◌','Hangout']];
  const communities = [{id:1,name:'Creative Corner',desc:'A home for artists, designers & dreamers.',members:'12.8k',icon:'🎨'}, {id:2,name:'Late Night Talks',desc:'Thoughts that only make sense after midnight.',members:'8.2k',icon:'🌙'}, {id:3,name:'Music Lovers',desc:'Discover tracks and share your playlists.',members:'6.4k',icon:'🎧'}, {id:4,name:'Gaming Zone',desc:'Casual games, chess and friendly challenges.',members:'4.1k',icon:'🎮'}];
  const pageTitle = active === 'Home' ? 'Your universe.' : active + '.';
  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#" onClick={e=>{e.preventDefault();setActive('Home')}}><span className="brand-mark">U</span><span>UC<span className="brand-accent">VERSE</span><small>YOUR WORLD. YOUR PEOPLE.</small></span></a>
      <button className="profile-switch"><Avatar initials="U" /><span><b>Your profile</b><small>@you</small></span><span className="dots">•••</span></button>
      <div className="nav-label">MENU</div>
      <nav>{nav.map(([icon,label])=><button key={label} className={active===label?'nav-item active':'nav-item'} onClick={()=>setActive(label)}><span className="nav-icon">{icon}</span>{label}{label==='Messages'&&<i className="nav-count">3</i>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="upgrade-card"><span>✦ UCVERSE PLUS</span><b>Your space. Elevated.</b><small>Unlock more ways to connect.</small><button onClick={()=>setActive('Upgrade')}>Explore plus ↗</button></div><button className={active==='Settings'?'nav-item active':'nav-item'} onClick={()=>setActive('Settings')}><span className="nav-icon">⚙</span>Settings</button><div className="side-footer">Made for your universe. ✦</div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="mobile-brand">UC<span>VERSE</span></div><div className="search"><span>⌕</span><input value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} placeholder="Search people, posts, communities..." /></div><div className="top-actions"><button className="icon-btn" aria-label="Notifications" onClick={()=>setNotice('You are all caught up! ✨')}>♧<i /></button><button className="top-avatar" onClick={()=>setActive('Settings')}>U</button></div></header>
      {notice && <div className="notice-bar">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
      <div className="content-grid">
        {active==='Music' ? <section className="music-view"><div className="music-heading"><span className="eyebrow">UCVERSE MUSIC</span><h1>Your sound. <span>Your space.</span></h1><p>Listen to music without leaving your UCVERSE.</p></div><div className="music-frame-wrap"><iframe className="music-frame" src="https://saaz-next.vercel.app/" title="Saaz music player" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowFullScreen loading="lazy" /></div><p className="music-fallback">If the player does not load here, <a href="https://saaz-next.vercel.app/" target="_blank" rel="noreferrer">open Saaz in a new tab</a>.</p></section>
        : active==='Messages' ? <section className="full-page"><div className="page-intro"><span className="eyebrow">YOUR CONNECTIONS</span><h1>Messages <span>& chats.</span></h1><p>Pick a conversation and say hello.</p></div><div className="messenger"><div className="chat-list"><div className="chat-list-head"><b>Inbox</b><span>✦ LIVE</span></div>{chats.map(c=><button key={c.id} className={chatId===c.id?'chat-person selected':'chat-person'} onClick={()=>setChatId(c.id)}><Avatar initials={c.initials} color={c.color}/><span className="chat-person-info"><b>{c.name}</b><small>{c.messages[c.messages.length-1]?.text || 'Say hello to everyone'}</small></span><i className="online-dot"/></button>)}</div><div className="chat-window"><div className="chat-window-head"><Avatar initials={currentChat.initials} color={currentChat.color} small/><div><b>{currentChat.name}</b><small>● Real-time community chat</small></div></div><div className="chat-messages">{chatLoading ? <div className="chat-state">Connecting to live chat…</div> : currentChat.messages.length === 0 ? <div className="chat-state">No messages yet. Be the first to say hello! 👋</div> : currentChat.messages.map((m,i)=><div key={m.id || i} className={m.from==='me'?'bubble-row mine':'bubble-row'}><div className="message-bubble">{m.from !== 'me' && <small className="chat-sender">{m.sender_name || 'Member'}</small>}{m.text}</div></div>)}</div>{chatError && <div className="chat-error">{chatError}</div>}<div className="chat-compose"><input value={messageDraft} onChange={e=>setMessageDraft(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendMessage()} placeholder="Write a message..." maxLength={2000} /><button onClick={sendMessage} disabled={!messageDraft.trim() || !currentUser}>Send ↗</button></div></div></div></section>
        : active==='Communities' ? <section className="full-page"><div className="page-intro"><span className="eyebrow">FIND YOUR PEOPLE</span><h1>Communities <span>you belong.</span></h1><p>Join spaces built around the things you love.</p></div><div className="community-create"><input value={newCommunity} onChange={e=>setNewCommunity(e.target.value)} placeholder="Name your new community..." /><button onClick={()=>{if(newCommunity.trim()){setNotice('Community idea saved locally: '+newCommunity);setNewCommunity('')}}}>＋ Create</button></div><div className="community-grid">{communities.map(c=><article className="community-card" key={c.id}><div className="community-icon">{c.icon}</div><h3>{c.name}</h3><p>{c.desc}</p><div className="community-foot"><small>👥 {c.members} members</small><button className={joined.includes(c.id)?'joined-btn':'join-btn'} onClick={()=>setJoined(joined.includes(c.id)?joined.filter(x=>x!==c.id):[...joined,c.id])}>{joined.includes(c.id)?'Joined ✓':'Join +'}</button></div></article>)}</div></section>
        : active==='Explore' ? <section className="full-page"><div className="page-intro"><span className="eyebrow">DISCOVER SOMETHING NEW</span><h1>Explore <span>your universe.</span></h1><p>People, ideas and conversations worth finding.</p></div><div className="explore-grid"><div className="explore-feature"><span>✦ FEATURED COMMUNITY</span><h2>Creative Corner</h2><p>Meet people who turn imagination into something real.</p><button onClick={()=>setActive('Communities')}>Explore communities ↗</button></div><div className="explore-feature explore-pink"><span>✦ FIND YOUR CIRCLE</span><h2>People you may know</h2><p>Start a conversation. Make a new connection.</p><button onClick={()=>setActive('Messages')}>Open messages ↗</button></div></div><h2 className="subheading">People to discover</h2><div className="discover-list">{people.filter(p=>p.name.toLowerCase().includes(searchTerm.toLowerCase())||p.handle.includes(searchTerm.toLowerCase())).map(p=><div className="discover-person" key={p.handle}><Avatar initials={p.initials} color={p.color}/><div><b>{p.name}</b><small>{p.handle} · {p.note}</small></div><button className="join-btn" onClick={()=>setFollowing(following.includes(p.handle)?following.filter(x=>x!==p.handle):[...following,p.handle])}>{following.includes(p.handle)?'Following ✓':'Follow +'}</button></div>)}</div></section>
        : active==='Reels' ? <section className="full-page"><div className="page-intro"><span className="eyebrow">SHORT FORM STORIES</span><h1>Reels <span>in motion.</span></h1><p>Quick moments from around your universe.</p></div><div className="reel-grid"><div className="reel-tile reel-one"><span>✦ UCVERSE MOMENTS</span><b>Make every little moment count. 🌅</b><small>By @kiarashah · ♡ 2.4k</small></div><div className="reel-tile reel-two"><span>✦ CREATIVE LIFE</span><b>POV: you finally follow your dream ✨</b><small>By @aaravm · ♡ 1.8k</small></div><div className="reel-tile reel-three"><span>✦ MUSIC VIBES</span><b>That one song on repeat 🎧</b><small>By @rey.exe · ♡ 986</small></div></div><p className="prototype-note">Reels preview — video uploads and playback will be connected in a later build.</p></section>
        : active==='Games' ? <section className="full-page"><div className="page-intro"><span className="eyebrow">PLAY TOGETHER</span><h1>Game zone <span>🎮</span></h1><p>A little friendly competition makes everything better.</p></div><div className="game-grid"><article className="game-card"><div>♟️</div><h3>Chess corner</h3><p>Challenge a friend to a classic match.</p><button onClick={()=>setNotice('Chess multiplayer is coming soon! ♟️')}>Coming soon</button></article><article className="game-card"><div>🧩</div><h3>Daily puzzle</h3><p>Give your brain a tiny workout.</p><button onClick={()=>setNotice('Daily puzzles are coming soon! 🧩')}>Coming soon</button></article><article className="game-card"><div>🎯</div><h3>Quick challenge</h3><p>Compete with your circle.</p><button onClick={()=>setNotice('Quick challenges are coming soon! 🎯')}>Coming soon</button></article></div></section>
        : active==='Hangout' ? <section className="full-page"><div className="page-intro"><span className="eyebrow">PULL UP A CHAIR</span><h1>Hangout <span>rooms.</span></h1><p>Find a room, meet new people and spend time together.</p></div><div className="room-grid"><article className="room-card"><span>🪩 LIVE ROOM</span><h3>Midnight Lounge</h3><p>Chill talks · Music · Good vibes</p><small>👥 18 people hanging out</small><button onClick={()=>setNotice('Room preview: live voice/video is coming soon!')}>Preview room ↗</button></article><article className="room-card"><span>☕ OPEN ROOM</span><h3>Study & Focus</h3><p>Quiet company while you get things done.</p><small>👥 7 people hanging out</small><button onClick={()=>setNotice('Room preview: live voice/video is coming soon!')}>Preview room ↗</button></article><article className="room-card"><span>🎧 MUSIC ROOM</span><h3>Now Playing</h3><p>Share tracks and discover new sounds.</p><small>👥 12 people hanging out</small><button onClick={()=>setActive('Music')}>Open music ↗</button></article></div></section>
        : active==='Settings' || active==='Upgrade' ? <section className="full-page"><div className="page-intro"><span className="eyebrow">MAKE IT YOURS</span><h1>{active} <span>✦</span></h1><p>Your UCVERSE preferences and profile.</p></div><div className="settings-card"><Avatar initials="U"/><div><h3>Your profile</h3><p>@you · Welcome to your universe.</p></div><button onClick={()=>setNotice('Profile editing will be available in the next build.')}>Edit profile</button></div><p className="prototype-note">Account login, profile photos, privacy controls and saved settings will be connected in a later build.</p></section>
        : <section className="feed-column"><div className="welcome-row"><div><div className="eyebrow">YOUR WORLD, YOUR PEOPLE ✦</div><h1>{pageTitle} <span>In your orbit.</span></h1><p>A little space for everything that makes you, you.</p></div><div className="weather-chip">✦ <span>YOUR SPACE</span></div></div><div className="stories"><div className="story"><div className="story-ring add-ring" onClick={()=>setNotice('Story uploads are coming soon!')}>＋</div><span>Your story</span></div>{people.map(p=><button className="story" key={p.handle}><div className="story-ring"><Avatar initials={p.initials} color={p.color}/></div><span>{p.name.split(' ')[0]}</span></button>)}</div><div className="section-heading"><div><span className="eyebrow">THE LATEST</span><h2>Your feed</h2></div><button className="sort-btn">For you⌄</button></div><div className="composer"><div className="composer-top"><Avatar initials="U"/><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="What’s happening in your universe?" rows="2"/></div><div className="composer-bottom"><div className="composer-tools"><button onClick={()=>setNotice('Photo uploads are coming soon.')}>▧ <span>Photo</span></button><button onClick={()=>setActive('Music')}>♫ <span>Music</span></button><button onClick={()=>setNotice('Mood stickers are coming soon.')}>☻ <span>Mood</span></button></div><button className="publish-btn" onClick={publish} disabled={!draft.trim()}>Share post ↗</button></div></div><div className="posts">{posts.map(post=><article className="post-card" key={post.id}><div className="post-head"><Avatar initials={post.initials} color={post.color}/><div className="post-author"><b>{post.name} <span className="verified">✦</span></b><small>{post.handle} · {post.time}</small></div><button className="more-btn">•••</button></div><p className="post-text">{post.text}</p><a className="post-tag" href="#">{post.tag}</a><div className="post-actions"><button onClick={()=>setLiked(liked.includes(post.id)?liked.filter(id=>id!==post.id):[...liked,post.id])} className={liked.includes(post.id)?'liked':''}>{liked.includes(post.id)?'♥':'♡'} <span>{post.likes+(liked.includes(post.id)?1:0)}</span></button><button onClick={()=>setShowComments(showComments.includes(post.id)?showComments.filter(id=>id!==post.id):[...showComments,post.id])}>▢ <span>{post.comments} comments</span></button><button onClick={()=>setNotice('Post link copied (preview).')}>↗ <span>Share</span></button><button className="save-btn" onClick={()=>setNotice('Post saved (preview).')}>⌑</button></div>{showComments.includes(post.id)&&<div className="comment-box"><input value={commentDraft[post.id]||''} onChange={e=>setCommentDraft({...commentDraft,[post.id]:e.target.value})} placeholder="Write a comment..."/><button onClick={()=>{if((commentDraft[post.id]||'').trim()){setPosts(posts.map(p=>p.id===post.id?{...p,comments:p.comments+1}:p));setCommentDraft({...commentDraft,[post.id]:''});setNotice('Comment added in this preview.')}}}>Comment</button></div>}</article>)}</div></section>}
        <aside className="right-column"><div className="side-panel"><div className="panel-title"><div><span className="eyebrow">YOUR CIRCLE</span><h3>People to know</h3></div><button onClick={()=>setActive('Explore')}>See all</button></div>{people.map(p=><div className="person-row" key={p.handle}><Avatar initials={p.initials} color={p.color} small/><div className="person-info"><b>{p.name}</b><small>{p.note}</small></div><button className={following.includes(p.handle)?'follow-btn following':'follow-btn'} onClick={()=>setFollowing(following.includes(p.handle)?following.filter(x=>x!==p.handle):[...following,p.handle])}>{following.includes(p.handle)?'✓':'+'}</button></div>)}</div><div className="event-card"><div className="event-glow">♫</div><span className="eyebrow">A SPACE FOR YOUR SOUND</span><h3>What’s your<br/>current vibe?</h3><p>Share a track. Find your people. Feel the moment.</p><button onClick={()=>setActive('Music')}>Explore music ↗</button></div><div className="side-panel trending"><div className="panel-title"><div><span className="eyebrow">AROUND UCVERSE</span><h3>Trending now</h3></div></div>{[['01','#MidnightThoughts','2.4k posts'],['02','#CreativeCorner','1.8k posts'],['03','#WeekendMood','986 posts']].map(t=><div className="trend-row" key={t[1]}><span>{t[0]}</span><div><b>{t[1]}</b><small>{t[2]}</small></div><button onClick={()=>setActive('Explore')}>↗</button></div>)}</div><div className="legal">About · Guidelines · Privacy · Terms<br/>© 2026 UCVERSE. Find your people.</div></aside>
      </div>
    </main>
  </div>;
}
export default App;