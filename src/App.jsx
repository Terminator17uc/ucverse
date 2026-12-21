import React, { useState } from 'react';

const people = [
  { name: 'Aarav Mehta', handle: '@aaravm', initials: 'AM', color: 'lavender', note: 'Building something new ✨' },
  { name: 'Kiara Shah', handle: '@kiarashah', initials: 'KS', color: 'peach', note: 'Collecting little moments 🌷' },
  { name: 'Reyansh', handle: '@rey.exe', initials: 'R', color: 'blue', note: 'Late night playlists 🎧' },
];

const initialPosts = [
  { id: 1, name: 'Kiara Shah', handle: '@kiarashah', initials: 'KS', color: 'peach', time: '12 min ago', text: 'Somewhere between the sunset and my favourite song. That’s my kind of peace. 🌅', tag: '#littlemoments', likes: 248, comments: 32 },
  { id: 2, name: 'Aarav Mehta', handle: '@aaravm', initials: 'AM', color: 'lavender', time: '38 min ago', text: 'Reminder: you’re allowed to grow at your own pace. No race, no rush. ✨', tag: '#mindset', likes: 186, comments: 19 },
];

function Avatar({ initials, color = 'blue', small = false }) {
  return <div className={`avatar ${color} ${small ? 'small' : ''}`}>{initials}</div>;
}

function App() {
  const [active, setActive] = useState('Home');
  const [posts, setPosts] = useState(initialPosts);
  const [draft, setDraft] = useState('');
  const [liked, setLiked] = useState([]);
  const [following, setFollowing] = useState([]);

  const publish = () => {
    if (!draft.trim()) return;
    setPosts([{ id: Date.now(), name: 'You', handle: '@you', initials: 'U', color: 'blue', time: 'Just now', text: draft.trim(), tag: '#myucverse', likes: 0, comments: 0 }, ...posts]);
    setDraft('');
  };

  const nav = [
    ['⌂', 'Home'], ['◎', 'Explore'], ['▤', 'Communities'], ['▣', 'Messages'],
    ['♫', 'Music'], ['◉', 'Reels'], ['♟', 'Games'], ['◌', 'Hangout'],
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#"><span className="brand-mark">U</span><span>UC<span className="brand-accent">VERSE</span><small>YOUR WORLD. YOUR PEOPLE.</small></span></a>
        <button className="profile-switch"><Avatar initials="U" /> <span><b>Your profile</b><small>@you</small></span><span className="dots">•••</span></button>
        <div className="nav-label">MENU</div>
        <nav>{nav.map(([icon, label]) => <button key={label} className={active === label ? 'nav-item active' : 'nav-item'} onClick={() => setActive(label)}><span className="nav-icon">{icon}</span>{label}{label === 'Messages' && <i className="nav-count">3</i>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="upgrade-card"><span>✦ UCVERSE PLUS</span><b>Your space. Elevated.</b><small>Unlock more ways to connect.</small><button onClick={() => setActive('Upgrade')}>Explore plus ↗</button></div><button className="nav-item"><span className="nav-icon">⚙</span>Settings</button><div className="side-footer">Made for your universe. ✦</div></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="mobile-brand">UC<span>VERSE</span></div><div className="search"><span>⌕</span><input placeholder="Search people, posts, communities..." /></div><div className="top-actions"><button className="icon-btn" aria-label="Notifications">♧<i /></button><button className="top-avatar">U</button></div></header>
        <div className="content-grid">
          {active === 'Music' ? (
            <section className="music-view">
              <div className="music-heading"><span className="eyebrow">UCVERSE MUSIC</span><h1>Your sound. <span>Your space.</span></h1><p>Listen to music without leaving your UCVERSE.</p></div>
              <div className="music-frame-wrap"><iframe className="music-frame" src="https://saaz-next.vercel.app/" title="Saaz music player" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowFullScreen loading="lazy" /></div>
              <p className="music-fallback">If the player does not load here, <a href="https://saaz-next.vercel.app/" target="_blank" rel="noreferrer">open Saaz in a new tab</a>.</p>
            </section>
          ) : (
            <section className="feed-column">
            <div className="welcome-row"><div><div className="eyebrow">MONDAY, YOUR WAY ✦</div><h1>{active === 'Home' ? 'Your universe.' : active + '.'} <span>In your orbit.</span></h1><p>A little space for everything that makes you, you.</p></div><div className="weather-chip">✦ <span>YOUR SPACE</span></div></div>
            <div className="stories"><div className="story add-story"><div className="story-ring add-ring">＋</div><span>Your story</span></div>{people.map(p => <button className="story" key={p.handle}><div className="story-ring"><Avatar initials={p.initials} color={p.color} /></div><span>{p.name.split(' ')[0]}</span></button>)}</div>
            <div className="section-heading"><div><span className="eyebrow">THE LATEST</span><h2>Your feed</h2></div><button className="sort-btn">For you⌄</button></div>
            <div className="composer"><div className="composer-top"><Avatar initials="U" /><textarea value={draft} onChange={e => setDraft(e.target.value)} placeholder="What’s happening in your universe?" rows="2" /></div><div className="composer-bottom"><div className="composer-tools"><button>▧ <span>Photo</span></button><button>♫ <span>Music</span></button><button>☻ <span>Mood</span></button></div><button className="publish-btn" onClick={publish} disabled={!draft.trim()}>Share post ↗</button></div></div>
            <div className="posts">{posts.map(post => <article className="post-card" key={post.id}><div className="post-head"><Avatar initials={post.initials} color={post.color} /><div className="post-author"><b>{post.name} <span className="verified">✦</span></b><small>{post.handle} · {post.time}</small></div><button className="more-btn">•••</button></div><p className="post-text">{post.text}</p><a className="post-tag" href="#">{post.tag}</a><div className="post-actions"><button onClick={() => setLiked(liked.includes(post.id) ? liked.filter(id => id !== post.id) : [...liked, post.id])} className={liked.includes(post.id) ? 'liked' : ''}>{liked.includes(post.id) ? '♥' : '♡'} <span>{post.likes + (liked.includes(post.id) ? 1 : 0)}</span></button><button>▢ <span>{post.comments} comments</span></button><button>↗ <span>Share</span></button><button className="save-btn">⌑</button></div></article>)}</div>
          </section>
          )}

          <aside className="right-column"><div className="side-panel"><div className="panel-title"><div><span className="eyebrow">YOUR CIRCLE</span><h3>People to know</h3></div><button>See all</button></div>{people.map(p => <div className="person-row" key={p.handle}><Avatar initials={p.initials} color={p.color} small /><div className="person-info"><b>{p.name}</b><small>{p.note}</small></div><button className={following.includes(p.handle) ? 'follow-btn following' : 'follow-btn'} onClick={() => setFollowing(following.includes(p.handle) ? following.filter(x => x !== p.handle) : [...following, p.handle])}>{following.includes(p.handle) ? '✓' : '+'}</button></div>)}</div>
            <div className="event-card"><div className="event-glow">♫</div><span className="eyebrow">A SPACE FOR YOUR SOUND</span><h3>What’s your<br/>current vibe?</h3><p>Share a track. Find your people. Feel the moment.</p><button onClick={() => setActive('Music')}>Explore music ↗</button></div>
            <div className="side-panel trending"><div className="panel-title"><div><span className="eyebrow">AROUND UCVERSE</span><h3>Trending now</h3></div></div>{[['01','#MidnightThoughts','2.4k posts'],['02','#CreativeCorner','1.8k posts'],['03','#WeekendMood','986 posts']].map(t => <div className="trend-row" key={t[1]}><span>{t[0]}</span><div><b>{t[1]}</b><small>{t[2]}</small></div><button>↗</button></div>)}</div>
            <div className="legal">About · Guidelines · Privacy · Terms<br/>© 2026 UCVERSE. Find your people.</div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default App;