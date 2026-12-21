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
function Avatar({ initials, color = 'blue', small = false }) { return <div className={`avatar ${color} ${small ? 'small' : ''}`}>{initials}</div>; }
const personName = p => p?.display_name || p?.name || p?.username || 'Member';
const personHandle = p => p?.handle || '@' + (p?.username || 'member');
const personInitials = p => p?.initials || personName(p).split(/\\s+/).map(x=>x[0]||'').join('').slice(0,2).toUpperCase() || 'U';
function App() {
  const [active, setActive] = useState('Home');
  const [posts, setPosts] = useState(initialPosts);
  const [draft, setDraft] = useState('');
  const [liked, setLiked] = useState([]);
  const [following, setFollowing] = useState([]);
  const [chats, setChats] = useState([]);
  const [chatId, setChatId] = useState(null);
  const [messageDraft, setMessageDraft] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [chatLoading, setChatLoading] = useState(true);
  const [chatError, setChatError] = useState('');
  const [peopleQuery, setPeopleQuery] = useState('');
  const [people, setPeople] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [newGroupName, setNewGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [editDraft, setEditDraft] = useState('');
  const [groupMemberToAdd, setGroupMemberToAdd] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [showGroupCreator, setShowGroupCreator] = useState(false);
  const [joined, setJoined] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [notice, setNotice] = useState('');
  const [showComments, setShowComments] = useState([]);
  const [commentDraft, setCommentDraft] = useState({});
  const [newCommunity, setNewCommunity] = useState('');
  const [tttBoard, setTttBoard] = useState(Array(9).fill(''));
  const [tttTurn, setTttTurn] = useState('X');
  const [tttResult, setTttResult] = useState('');
  const [rpsResult, setRpsResult] = useState('Choose your move!');
  const [rpsScore, setRpsScore] = useState({you:0,bot:0});
  const [guessTarget, setGuessTarget] = useState(() => Math.floor(Math.random()*20)+1);
  const [guessInput, setGuessInput] = useState('');
  const [guessMessage, setGuessMessage] = useState('I picked a number from 1 to 20.');
  const playTicTacToe = index => {
    if (tttBoard[index] || tttResult) return;
    const next = [...tttBoard]; next[index] = tttTurn;
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const win = lines.some(([a,b,c]) => next[a] && next[a]===next[b] && next[b]===next[c]);
    setTttBoard(next);
    if (win) setTttResult(tttTurn + ' wins! 🎉');
    else if (next.every(Boolean)) setTttResult("It's a draw! 🤝");
    else setTttTurn(tttTurn==='X'?'O':'X');
  };
  const resetTicTacToe = () => {setTttBoard(Array(9).fill(''));setTttTurn('X');setTttResult('');};
  const playRps = move => {
    const options=['Rock','Paper','Scissors']; const bot=options[Math.floor(Math.random()*3)];
    const outcome=move===bot?'Draw!':(move==='Rock'&&bot==='Scissors'||move==='Paper'&&bot==='Rock'||move==='Scissors'&&bot==='Paper')?'You win! 🎉':'Bot wins!';
    setRpsResult('You: '+move+' · UC Bot: '+bot+' — '+outcome);
    if(outcome.startsWith('You win'))setRpsScore(p=>({...p,you:p.you+1}));
    if(outcome.startsWith('Bot wins'))setRpsScore(p=>({...p,bot:p.bot+1}));
  };
  const checkGuess = () => {
    const n=Number(guessInput);
    if(!Number.isInteger(n)||n<1||n>20){setGuessMessage('Enter a whole number from 1 to 20.');return;}
    if(n===guessTarget)setGuessMessage('Correct! You got it! 🎉 Pick a new number to play again.');
    else setGuessMessage(n<guessTarget?'Too low! Try a bigger number.':'Too high! Try a smaller number.');
  };
  const newGuessRound = () => {setGuessTarget(Math.floor(Math.random()*20)+1);setGuessInput('');setGuessMessage('New number picked. Good luck!');};
  const currentChat = chats.find(c => c.id === chatId) || chats[0] || { id: null, name: 'Choose a chat', initials: '?', color: 'blue', messages: [], members: [] };

  const publish = () => {
    const text = draft.trim();
    if (!text) return;
    const displayName = currentUser?.user_metadata?.display_name || currentUser?.user_metadata?.username || currentUser?.email?.split('@')[0] || 'You';
    const handle = '@' + displayName.toLowerCase().replace(/[^a-z0-9_]/g, '');
    const initials = displayName.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
    const newPost = { id: `post-${Date.now()}`, name: displayName, handle, initials: initials || 'U', color: 'lavender', time: 'just now', text, tag: '', likes: 0, comments: 0 };
    setPosts(previous => [newPost, ...previous]);
    setDraft('');
    setNotice('Your post has been shared! ✨');
  };

  async function loadInbox(user) {
    const [membershipResult, requestResult, peopleResult] = await Promise.all([
      supabase.from('conversation_members').select('conversation_id, role, conversation:conversations(id,kind,title,description,avatar_url,invite_code,pinned_message_id,created_by,created_at)').eq('user_id', user.id),
      supabase.from('friend_requests').select('id,requester_id,addressee_id,status,created_at').or('requester_id.eq.'+user.id+',addressee_id.eq.'+user.id).order('created_at',{ascending:false}),
      supabase.from('profiles').select('id,display_name,username').neq('id',user.id).order('username',{ascending:true}).limit(100)
    ]);
    if (membershipResult.error) throw membershipResult.error;
    if (requestResult.error) throw requestResult.error;
    if (peopleResult.error) throw peopleResult.error;
    const memberships = membershipResult.data || [];
    const conversationIds = memberships.map(row => row.conversation_id);
    const [membersResult, messagesResult] = conversationIds.length ? await Promise.all([
      supabase.from('conversation_members').select('conversation_id,user_id,role').in('conversation_id',conversationIds),
      supabase.from('messages').select('id,conversation_id,sender_id,body,reply_to_id,edited_at,deleted_at,created_at').in('conversation_id',conversationIds).order('created_at',{ascending:true}).limit(500)
    ]) : [{data:[],error:null},{data:[],error:null}];
    if (membersResult.error) throw membersResult.error;
    if (messagesResult.error) throw messagesResult.error;
    const messageIds=(messagesResult.data||[]).map(m=>m.id);
    const reactionsResult=messageIds.length?await supabase.from('message_reactions').select('id,message_id,user_id,emoji').in('message_id',messageIds):{data:[],error:null};
    if(reactionsResult.error)throw reactionsResult.error;
    const reactionMap={};(reactionsResult.data||[]).forEach(r=>{reactionMap[r.message_id]??=[];reactionMap[r.message_id].push(r)});
    const memberIds = [...new Set((membersResult.data || []).map(row=>row.user_id))];
    const profileResult = memberIds.length ? await supabase.from('profiles').select('id,display_name,username').in('id',memberIds) : {data:[],error:null};
    if (profileResult.error) throw profileResult.error;
    const profileMap = Object.fromEntries((profileResult.data || []).map(p=>[p.id,p]));
    const nextChats = memberships.map(({conversation_id,conversation})=>{
      const members=(membersResult.data||[]).filter(m=>m.conversation_id===conversation_id);
      const other=members.find(m=>m.user_id!==user.id);
      const otherProfile=other ? profileMap[other.user_id] : null;
      const name=conversation?.kind==='group' ? conversation.title : (otherProfile?.display_name || otherProfile?.username || 'Friend');
      const messages=(messagesResult.data||[]).filter(m=>m.conversation_id===conversation_id).map(m=>({
        id:m.id,from:m.sender_id===user.id?'me':'them',text:m.deleted_at?'This message was deleted':m.body,sender_id:m.sender_id,reply_to_id:m.reply_to_id,edited_at:m.edited_at,deleted_at:m.deleted_at,reactions:reactionMap[m.id]||[],
        sender_name:profileMap[m.sender_id]?.display_name || profileMap[m.sender_id]?.username || 'Member',
        created_at:m.created_at
      }));
      return {id:conversation_id,kind:conversation?.kind||'direct',name,description:conversation?.description||'',avatar_url:conversation?.avatar_url,invite_code:conversation?.invite_code,pinned_message_id:conversation?.pinned_message_id,initials:(name||'U').slice(0,2).toUpperCase(),color:conversation?.kind==='group'?'peach':'lavender',messages,members:members.map(m=>m.user_id),memberRows:members,role:members.find(m=>m.user_id===user.id)?.role||'member',created_by:conversation?.created_by};
    });
    setChats(nextChats);
    setFriendRequests(requestResult.data || []);
    setPeople(peopleResult.data || []);
    setChatId(previous=>nextChats.some(c=>c.id===previous)?previous:(nextChats[0]?.id||null));
    const selected=nextChats.find(c=>c.id===chatId)||nextChats[0];if(selected)setGroupDescription(selected.description||'');
    setChatLoading(false);
  }

  useEffect(() => {
    let alive=true;
    let messageChannel;
    let requestChannel;
    async function connectChat(){
      const {data,error}=await supabase.auth.getUser();
      if(error||!data?.user){if(alive){setChatError('Please sign in again to use messages.');setChatLoading(false);}return;}
      const user=data.user;
      if(alive)setCurrentUser(user);
      const displayName=user.user_metadata?.display_name || user.email?.split('@')[0] || 'Member';
      const username=user.user_metadata?.username || 'member_'+user.id.slice(0,8);
      const {error:profileError}=await supabase.from('profiles').upsert({id:user.id,display_name:displayName,username},{onConflict:'id'});
      if(profileError){if(alive){setChatError('Profile setup: '+profileError.message);setChatLoading(false);}return;}
      try{await loadInbox(user);}catch(err){if(alive){setChatError(err.message||'Could not load messages.');setChatLoading(false);}return;}
      messageChannel=supabase.channel('ucverse-private-messages-'+user.id)
        .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},async payload=>{
          const row=payload.new;if(!alive)return;
          let senderName=displayName;
          if(row.sender_id!==user.id){
            const {data:senderProfile}=await supabase.from('profiles').select('display_name,username').eq('id',row.sender_id).maybeSingle();
            senderName=senderProfile?.display_name||senderProfile?.username||'Member';
          }
          if(!alive)return;
          setChats(previous=>previous.map(chat=>chat.id!==row.conversation_id?chat:{
            ...chat,messages:chat.messages.some(m=>m.id===row.id)?chat.messages:[...chat.messages,{
              id:row.id,from:row.sender_id===user.id?'me':'them',text:row.body,sender_id:row.sender_id,
              sender_name:senderName,created_at:row.created_at
            }]
          }));
        }).subscribe();
      requestChannel=supabase.channel('ucverse-friend-requests-'+user.id)
        .on('postgres_changes',{event:'*',schema:'public',table:'friend_requests'},()=>{if(alive)loadInbox(user).catch(err=>setChatError(err.message));}).subscribe();
    }
    connectChat();
    return()=>{alive=false;if(messageChannel)supabase.removeChannel(messageChannel);if(requestChannel)supabase.removeChannel(requestChannel);};
  }, []);

  const sendMessage = async () => {
    const body=messageDraft.trim();
    if(!body||!currentUser||!currentChat.id)return;
    setChatError('');
    const {data,error}=await supabase.from('messages').insert({conversation_id:currentChat.id,sender_id:currentUser.id,body,reply_to_id:replyTo?.id||null}).select('id,conversation_id,sender_id,body,reply_to_id,created_at').single();
    if(error){setChatError(error.message);return;}
    setChats(previous=>previous.map(chat=>chat.id!==currentChat.id?chat:{
      ...chat,messages:chat.messages.some(m=>m.id===data.id)?chat.messages:[...chat.messages,{id:data.id,from:'me',text:data.body,sender_id:data.sender_id,sender_name:'You',reply_to_id:data.reply_to_id,created_at:data.created_at}]
    }));
    setMessageDraft('');setReplyTo(null);
  };

  const sendFriendRequest = async person => {
    setChatError('');
    const previous=friendRequests.find(r=>r.requester_id===currentUser.id&&r.addressee_id===person.id);
    if(previous?.status==='rejected'){
      const {error:deleteError}=await supabase.from('friend_requests').delete().eq('id',previous.id);
      if(deleteError){setChatError(deleteError.message);return;}
    }
    const {error}=await supabase.from('friend_requests').insert({requester_id:currentUser.id,addressee_id:person.id});
    if(error){setChatError(error.code==='23505'?'A request already exists.':error.message);return;}
    setNotice('Friend request sent to '+(person.display_name||person.username)+'.');
    await loadInbox(currentUser);
  };
  const respondToRequest = async (requestId,status) => {
    const {error}=await supabase.from('friend_requests').update({status,updated_at:new Date().toISOString()}).eq('id',requestId);
    if(error){setChatError(error.message);return;}
    await loadInbox(currentUser);
  };
  const startDirectChat = async person => {
    const existing=chats.find(c=>c.kind==='direct'&&c.members.includes(person.id));
    if(existing){setChatId(existing.id);return;}
    const {data:conversation,error}=await supabase.from('conversations').insert({kind:'direct',created_by:currentUser.id}).select('id').single();
    if(error){setChatError(error.message);return;}
    const {error:memberError}=await supabase.from('conversation_members').insert([{conversation_id:conversation.id,user_id:currentUser.id,role:'owner'},{conversation_id:conversation.id,user_id:person.id,role:'member'}]);
    if(memberError){setChatError(memberError.message);return;}
    await loadInbox(currentUser);
    setChatId(conversation.id);
  };
  const updateGroupDetails = async () => {
    if(!currentChat.id||currentChat.kind!=='group'||currentChat.role!=='owner')return;
    const {error}=await supabase.from('conversations').update({description:groupDescription}).eq('id',currentChat.id);
    if(error){setChatError(error.message);return;} await loadInbox(currentUser);setNotice('Group details updated ✨');
  };
  const addGroupMember = async () => {
    if(!groupMemberToAdd||!currentChat.id||!['owner','admin'].includes(currentChat.role))return;
    const {error}=await supabase.from('conversation_members').insert({conversation_id:currentChat.id,user_id:groupMemberToAdd,role:'member'});
    if(error){setChatError(error.message);return;}setGroupMemberToAdd('');await loadInbox(currentUser);setNotice('Member added to group.');
  };
  const changeMemberRole = async (memberId,role) => {
    const {error}=await supabase.from('conversation_members').update({role}).eq('conversation_id',currentChat.id).eq('user_id',memberId);
    if(error){setChatError(error.message);return;}await loadInbox(currentUser);
  };
  const removeGroupMember = async memberId => {
    const {error}=await supabase.from('conversation_members').delete().eq('conversation_id',currentChat.id).eq('user_id',memberId);
    if(error){setChatError(error.message);return;}await loadInbox(currentUser);
  };
  const pinMessage = async messageId => {
    const {error}=await supabase.from('conversations').update({pinned_message_id:messageId}).eq('id',currentChat.id);
    if(error){setChatError(error.message);return;}await loadInbox(currentUser);setNotice('Message pinned.');
  };
  const deleteMessage = async messageId => {
    const {error}=await supabase.from('messages').update({body:'',deleted_at:new Date().toISOString()}).eq('id',messageId).eq('sender_id',currentUser.id);
    if(error){setChatError(error.message);return;}await loadInbox(currentUser);
  };
  const saveEditedMessage = async () => {
    const {error}=await supabase.from('messages').update({body:editDraft.trim(),edited_at:new Date().toISOString()}).eq('id',editingMessage).eq('sender_id',currentUser.id);
    if(error){setChatError(error.message);return;}setEditingMessage(null);setEditDraft('');await loadInbox(currentUser);
  };
  const toggleReaction = async (messageId,emoji) => {
    const {data}=await supabase.from('message_reactions').select('id').eq('message_id',messageId).eq('user_id',currentUser.id).eq('emoji',emoji).maybeSingle();
    const result=data?await supabase.from('message_reactions').delete().eq('id',data.id):await supabase.from('message_reactions').insert({message_id:messageId,user_id:currentUser.id,emoji});
    if(result.error)setChatError(result.error.message);else await loadInbox(currentUser);
  };
  const createGroup = async () => {
    const title=newGroupName.trim();
    if(!title||!selectedMembers.length||!currentUser)return;
    const {data:conversation,error}=await supabase.from('conversations').insert({kind:'group',title,created_by:currentUser.id}).select('id').single();
    if(error){setChatError(error.message);return;}
    const rows=[{conversation_id:conversation.id,user_id:currentUser.id,role:'owner'},...selectedMembers.map(id=>({conversation_id:conversation.id,user_id:id,role:'member'}))];
    const {error:memberError}=await supabase.from('conversation_members').insert(rows);
    if(memberError){setChatError(memberError.message);return;}
    setNewGroupName('');setSelectedMembers([]);setShowGroupCreator(false);
    await loadInbox(currentUser);
    setChatId(conversation.id);
    setNotice('Your group is ready! ✨');
  };
  const nav = [['⌂','Home'],['◎','Explore'],['▤','Communities'],['▣','Messages'],['♫','Music'],['▣','Movies'],['◉','Reels'],['♟','Games'],['◌','Hangout']];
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
        : active==='Movies' ? <section className="music-view"><div className="music-heading"><span className="eyebrow">UCVERSE MOVIES</span><h1>Movie night. <span>Your space.</span></h1><p>GhostFlix does not allow being embedded inside UCVERSE, so open it securely in a new tab.</p></div><div className="music-frame-wrap" style={{minHeight:260,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:18,padding:32,textAlign:"center"}}><div style={{fontSize:64}}>🍿</div><h2 style={{margin:0}}>Ready for movie night?</h2><p style={{margin:0}}>GhostFlix will open separately. UCVERSE will stay right here.</p><a href="https://ghostflix.cx/" target="_blank" rel="noopener noreferrer" className="publish-btn" style={{display:"inline-flex",alignItems:"center",textDecoration:"none",padding:"14px 24px"}}>Open GhostFlix ↗</a></div><p className="music-fallback">If the new tab does not open, visit <a href="https://ghostflix.cx/" target="_blank" rel="noopener noreferrer">ghostflix.cx</a> directly.</p></section>
        : active==='Messages' ? <section className="full-page">
          <div className="page-intro"><span className="eyebrow">YOUR CONNECTIONS</span><h1>Private messages <span>& groups.</span></h1><p>Chat one-to-one with friends or make your own group.</p></div>
          <div className="messenger private-messenger">
            <div className="chat-list">
              <div className="chat-list-head"><b>Inbox</b><button onClick={()=>setShowGroupCreator(v=>!v)}>＋ New group</button></div>
              {chatLoading?<div className="chat-state">Loading your chats…</div>:chats.length===0?<div className="chat-state">No conversations yet. Find a friend below to start one.</div>:chats.map(c=><button key={c.id} className={chatId===c.id?'chat-person selected':'chat-person'} onClick={()=>{setChatId(c.id);setGroupDescription(c.description||'')}}><Avatar initials={c.initials} color={c.color}/><span className="chat-person-info"><b>{c.name}</b><small>{c.messages[c.messages.length-1]?.text || (c.kind==='group'?'Your group is ready':'Start a private conversation')}</small></span><i className="online-dot"/></button>)}
              {showGroupCreator&&<div className="group-creator"><b>Create your group</b><input value={newGroupName} onChange={e=>setNewGroupName(e.target.value)} placeholder="Group name" maxLength={60}/><small>Select members</small><div className="member-picker">{people.filter(p=>friendRequests.some(r=>r.status==='accepted'&&((r.requester_id===currentUser?.id&&r.addressee_id===p.id)||(r.addressee_id===currentUser?.id&&r.requester_id===p.id)))).map(p=><label key={p.id}><input type="checkbox" checked={selectedMembers.includes(p.id)} onChange={e=>setSelectedMembers(prev=>e.target.checked?[...prev,p.id]:prev.filter(id=>id!==p.id))}/>{p.display_name||p.username}</label>)}</div><button onClick={createGroup} disabled={!newGroupName.trim()||!selectedMembers.length}>Create group ↗</button></div>}
              <div className="people-search"><b>Find people</b><input value={peopleQuery} onChange={e=>setPeopleQuery(e.target.value)} placeholder="Search username or name…"/>{people.filter(p=>(p.display_name||'').toLowerCase().includes(peopleQuery.toLowerCase())||(p.username||'').toLowerCase().includes(peopleQuery.toLowerCase())).slice(0,12).map(p=>{
                const request=friendRequests.find(r=>(r.requester_id===currentUser?.id&&r.addressee_id===p.id)||(r.addressee_id===currentUser?.id&&r.requester_id===p.id));
                const isFriend=request?.status==='accepted';
                const incoming=request?.addressee_id===currentUser?.id&&request?.status==='pending';
                return <div className="people-result" key={p.id}><span><b>{p.display_name||p.username||'Member'}</b><small>@{p.username||'member'}</small></span>{isFriend?<button onClick={()=>startDirectChat(p)}>Message</button>:incoming?<div className="request-actions"><button onClick={()=>respondToRequest(request.id,'accepted')}>Accept</button><button onClick={()=>respondToRequest(request.id,'rejected')}>Decline</button></div>:request?.status==='pending'?<small>Request sent</small>:<button onClick={()=>sendFriendRequest(p)}>＋ Add</button>}</div>;
              })}</div>
              {friendRequests.some(r=>r.addressee_id===currentUser?.id&&r.status==='pending')&&<div className="incoming-requests"><b>Friend requests</b>{friendRequests.filter(r=>r.addressee_id===currentUser?.id&&r.status==='pending').map(r=>{const p=people.find(x=>x.id===r.requester_id);return <div className="people-result" key={r.id}><span>{p?.display_name||p?.username||'New member'}</span><div className="request-actions"><button onClick={()=>respondToRequest(r.id,'accepted')}>Accept</button><button onClick={()=>respondToRequest(r.id,'rejected')}>Decline</button></div></div>})}</div>}
            </div>
            <div className="chat-window">
              <div className="chat-window-head"><Avatar initials={currentChat.initials} color={currentChat.color} small/><div><b>{currentChat.name}</b><small>{currentChat.kind==='group'?'✦ Group · '+currentChat.members.length+' members':'🔒 Private conversation'}</small></div></div>
              {currentChat.kind==='group'&&currentChat.pinned_message_id&&<div className="pinned-banner">📌 Pinned: {currentChat.messages.find(m=>m.id===currentChat.pinned_message_id)?.text||'Pinned message'}</div>}{currentChat.kind==='group'&&<div className="group-tools"><div className="group-tools-title">✦ GROUP DETAILS <span>{currentChat.role}</span></div><div className="group-description"><input value={groupDescription} onChange={e=>setGroupDescription(e.target.value)} placeholder="Add a group description…" maxLength={240}/><button onClick={updateGroupDetails} disabled={currentChat.role!=='owner'}>Save</button></div><div className="group-invite">Invite code: <code>{currentChat.invite_code||'Loading…'}</code><button onClick={()=>{navigator.clipboard?.writeText(currentChat.invite_code||'');setNotice('Invite code copied!')}}>Copy link</button></div>{['owner','admin'].includes(currentChat.role)&&<div className="group-add"><select value={groupMemberToAdd} onChange={e=>setGroupMemberToAdd(e.target.value)}><option value="">Add a friend…</option>{people.filter(p=>friendRequests.some(r=>r.status==='accepted'&&((r.requester_id===currentUser?.id&&r.addressee_id===p.id)||(r.addressee_id===currentUser?.id&&r.requester_id===p.id)))&&!currentChat.members.includes(p.id)).map(p=><option key={p.id} value={p.id}>{p.display_name||p.username}</option>)}</select><button onClick={addGroupMember} disabled={!groupMemberToAdd}>Add member</button></div>}<div className="group-member-list">{currentChat.memberRows?.map(m=>{const p=people.find(x=>x.id===m.user_id);const isOwner=m.role==='owner';return <div className="group-member" key={m.user_id}><span>{p?.display_name||p?.username||(m.user_id===currentUser?.id?'You':'Member')} <small>{m.role}</small></span>{currentChat.role==='owner'&&!isOwner&&<><button onClick={()=>changeMemberRole(m.user_id,m.role==='admin'?'member':'admin')}>{m.role==='admin'?'Remove admin':'Make admin'}</button><button onClick={()=>removeGroupMember(m.user_id)}>Remove</button></>}</div>})}</div></div>}
              <div className="chat-messages">{!currentChat.id?<div className="chat-state">Choose a conversation or message a friend to begin. 💬</div>:chatLoading?<div className="chat-state">Connecting…</div>:currentChat.messages.length===0?<div className="chat-state">No messages yet. Say hello! 👋</div>:currentChat.messages.map((m,i)=><div key={m.id||i} className={m.from==='me'?'bubble-row mine':'bubble-row'}><div className="message-bubble">{m.from!=='me'&&<small className="chat-sender">{m.sender_name||'Member'}</small>}{m.reply_to_id&&<small className="chat-sender">↳ Reply</small>}{editingMessage===m.id?<><input value={editDraft} onChange={e=>setEditDraft(e.target.value)}/><button onClick={saveEditedMessage}>Save</button></>:<>{m.text}{m.edited_at&&<small> · edited</small>}</>}{m.reactions?.length>0&&<div className="reaction-strip">{Object.entries(m.reactions.reduce((acc,r)=>({...acc,[r.emoji]:(acc[r.emoji]||0)+1}),{})).map(([emoji,count])=><span key={emoji}>{emoji} {count}</span>)}</div>}<div className="message-actions"><button onClick={()=>setReplyTo(m)}>↩ Reply</button><button onClick={()=>toggleReaction(m.id,'❤️')}>❤️</button><button onClick={()=>toggleReaction(m.id,'😂')}>😂</button>{m.from==='me'&&!m.deleted_at&&<><button onClick={()=>{setEditingMessage(m.id);setEditDraft(m.text)}}>Edit</button><button onClick={()=>deleteMessage(m.id)}>Delete</button></>}{currentChat.kind==='group'&&['owner','admin'].includes(currentChat.role)&&<button onClick={()=>pinMessage(m.id)}>Pin</button>}</div></div></div>)}</div>
              {chatError&&<div className="chat-error">{chatError}</div>}
              {replyTo&&<div className="replying-to">Replying to: {replyTo.text}<button onClick={()=>setReplyTo(null)}>×</button></div>}<div className="chat-compose"><input value={messageDraft} onChange={e=>setMessageDraft(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendMessage()} placeholder={currentChat.id?'Write a message…':'Select a chat first'} maxLength={2000} disabled={!currentChat.id}/><button onClick={sendMessage} disabled={!messageDraft.trim()||!currentChat.id||!currentUser}>Send ↗</button></div>
            </div>
          </div>
        </section>
        : active==='Communities' ? <section className="full-page"><div className="page-intro"><span className="eyebrow">FIND YOUR PEOPLE</span><h1>Communities <span>you belong.</span></h1><p>Join spaces built around the things you love.</p></div><div className="community-create"><input value={newCommunity} onChange={e=>setNewCommunity(e.target.value)} placeholder="Name your new community..." /><button onClick={()=>{if(newCommunity.trim()){setNotice('Community idea saved locally: '+newCommunity);setNewCommunity('')}}}>＋ Create</button></div><div className="community-grid">{communities.map(c=><article className="community-card" key={c.id}><div className="community-icon">{c.icon}</div><h3>{c.name}</h3><p>{c.desc}</p><div className="community-foot"><small>👥 {c.members} members</small><button className={joined.includes(c.id)?'joined-btn':'join-btn'} onClick={()=>setJoined(joined.includes(c.id)?joined.filter(x=>x!==c.id):[...joined,c.id])}>{joined.includes(c.id)?'Joined ✓':'Join +'}</button></div></article>)}</div></section>
        : active==='Explore' ? <section className="full-page"><div className="page-intro"><span className="eyebrow">DISCOVER SOMETHING NEW</span><h1>Explore <span>your universe.</span></h1><p>People, ideas and conversations worth finding.</p></div><div className="explore-grid"><div className="explore-feature"><span>✦ FEATURED COMMUNITY</span><h2>Creative Corner</h2><p>Meet people who turn imagination into something real.</p><button onClick={()=>setActive('Communities')}>Explore communities ↗</button></div><div className="explore-feature explore-pink"><span>✦ FIND YOUR CIRCLE</span><h2>People you may know</h2><p>Start a conversation. Make a new connection.</p><button onClick={()=>setActive('Messages')}>Open messages ↗</button></div></div><h2 className="subheading">People to discover</h2><div className="discover-list">{people.filter(p=>personName(p).toLowerCase().includes(searchTerm.toLowerCase())||personHandle(p).toLowerCase().includes(searchTerm.toLowerCase())).map(p=><div className="discover-person" key={p.id||personHandle(p)}><Avatar initials={personInitials(p)} color={p.color||'lavender'}/><div><b>{personName(p)}</b><small>{personHandle(p)} · {p.note||'UCVERSE member'}</small></div><button className="join-btn" onClick={()=>setFollowing(following.includes(personHandle(p))?following.filter(x=>x!==personHandle(p)):[...following,personHandle(p)])}>{following.includes(personHandle(p))?'Following ✓':'Follow +'}</button></div>)}</div></section>
        : active==='Reels' ? <section className="full-page"><div className="page-intro"><span className="eyebrow">SHORT FORM STORIES</span><h1>Reels <span>in motion.</span></h1><p>Quick moments from around your universe.</p></div><div className="reel-grid"><div className="reel-tile reel-one"><span>✦ UCVERSE MOMENTS</span><b>Make every little moment count. 🌅</b><small>By @kiarashah · ♡ 2.4k</small></div><div className="reel-tile reel-two"><span>✦ CREATIVE LIFE</span><b>POV: you finally follow your dream ✨</b><small>By @aaravm · ♡ 1.8k</small></div><div className="reel-tile reel-three"><span>✦ MUSIC VIBES</span><b>That one song on repeat 🎧</b><small>By @rey.exe · ♡ 986</small></div></div><p className="prototype-note">Reels preview — video uploads and playback will be connected in a later build.</p></section>
        : active==='Games' ? <section className="full-page"><div className="page-intro"><span className="eyebrow">PLAY & HAVE FUN</span><h1>Game zone <span>🎮</span></h1><p>Three mini-games you can play right now. Challenge your friends by taking turns on the same screen!</p></div><div className="game-grid">
          <article className="game-card"><div>⭕</div><h3>Tic-Tac-Toe</h3><p>{tttResult||('Your turn: '+tttTurn)}</p><div style={{display:'grid',gridTemplateColumns:'repeat(3, minmax(52px, 72px))',gap:7,justifyContent:'center',margin:'18px 0'}}>{tttBoard.map((cell,i)=><button key={i} onClick={()=>playTicTacToe(i)} style={{height:64,fontSize:27,fontWeight:800,borderRadius:12,border:'1px solid var(--line, #ddd)',background:'var(--card, #fff)',color:'var(--text, #222)'}}>{cell}</button>)}</div><button onClick={resetTicTacToe}>Restart game ↻</button></article>
          <article className="game-card"><div>✊</div><h3>Rock Paper Scissors</h3><p>{rpsResult}</p><div style={{display:'flex',gap:7,justifyContent:'center',flexWrap:'wrap',margin:'18px 0'}}>{['Rock','Paper','Scissors'].map(m=><button key={m} onClick={()=>playRps(m)}>{m}</button>)}</div><p><b>You {rpsScore.you} — {rpsScore.bot} UC Bot</b></p><button onClick={()=>{setRpsScore({you:0,bot:0});setRpsResult('Score reset. Choose your move!')}}>Reset score ↻</button></article>
          <article className="game-card"><div>🔢</div><h3>Number Guess</h3><p>{guessMessage}</p><div style={{display:'flex',gap:8,justifyContent:'center',margin:'18px 0'}}><input type="number" min="1" max="20" value={guessInput} onChange={e=>setGuessInput(e.target.value)} placeholder="1–20" style={{width:90,minWidth:0}}/><button onClick={checkGuess}>Guess</button></div><button onClick={newGuessRound}>New number ↻</button></article>
        </div><p className="prototype-note">Mini-games run in your browser. Online multiplayer and friend invites can be added next.</p></section>
        : active==='Hangout' ? <section className="full-page"><div className="page-intro"><span className="eyebrow">PULL UP A CHAIR</span><h1>Hangout <span>rooms.</span></h1><p>Find a room, meet new people and spend time together.</p></div><div className="room-grid"><article className="room-card"><span>🪩 LIVE ROOM</span><h3>Midnight Lounge</h3><p>Chill talks · Music · Good vibes</p><small>👥 18 people hanging out</small><button onClick={()=>setNotice('Room preview: live voice/video is coming soon!')}>Preview room ↗</button></article><article className="room-card"><span>☕ OPEN ROOM</span><h3>Study & Focus</h3><p>Quiet company while you get things done.</p><small>👥 7 people hanging out</small><button onClick={()=>setNotice('Room preview: live voice/video is coming soon!')}>Preview room ↗</button></article><article className="room-card"><span>🎧 MUSIC ROOM</span><h3>Now Playing</h3><p>Share tracks and discover new sounds.</p><small>👥 12 people hanging out</small><button onClick={()=>setActive('Music')}>Open music ↗</button></article></div></section>
        : active==='Settings' || active==='Upgrade' ? <section className="full-page"><div className="page-intro"><span className="eyebrow">MAKE IT YOURS</span><h1>{active} <span>✦</span></h1><p>Your UCVERSE preferences and profile.</p></div><div className="settings-card"><Avatar initials="U"/><div><h3>Your profile</h3><p>@you · Welcome to your universe.</p></div><button onClick={()=>setNotice('Profile editing will be available in the next build.')}>Edit profile</button></div><p className="prototype-note">Account login, profile photos, privacy controls and saved settings will be connected in a later build.</p></section>
        : <section className="feed-column"><div className="welcome-row"><div><div className="eyebrow">YOUR WORLD, YOUR PEOPLE ✦</div><h1>{pageTitle} <span>In your orbit.</span></h1><p>A little space for everything that makes you, you.</p></div><div className="weather-chip">✦ <span>YOUR SPACE</span></div></div><div className="stories"><div className="story"><div className="story-ring add-ring" onClick={()=>setNotice('Story uploads are coming soon!')}>＋</div><span>Your story</span></div>{people.map(p=><button className="story" key={p.id||personHandle(p)}><div className="story-ring"><Avatar initials={personInitials(p)} color={p.color||'lavender'}/></div><span>{personName(p).split(' ')[0]}</span></button>)}</div><div className="section-heading"><div><span className="eyebrow">THE LATEST</span><h2>Your feed</h2></div><button className="sort-btn">For you⌄</button></div><div className="composer"><div className="composer-top"><Avatar initials="U"/><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="What’s happening in your universe?" rows="2"/></div><div className="composer-bottom"><div className="composer-tools"><button onClick={()=>setNotice('Photo uploads are coming soon.')}>▧ <span>Photo</span></button><button onClick={()=>setActive('Music')}>♫ <span>Music</span></button><button onClick={()=>setNotice('Mood stickers are coming soon.')}>☻ <span>Mood</span></button></div><button className="publish-btn" onClick={publish} disabled={!draft.trim()}>Share post ↗</button></div></div><div className="posts">{posts.map(post=><article className="post-card" key={post.id}><div className="post-head"><Avatar initials={post.initials} color={post.color}/><div className="post-author"><b>{post.name} <span className="verified">✦</span></b><small>{post.handle} · {post.time}</small></div><button className="more-btn">•••</button></div><p className="post-text">{post.text}</p><a className="post-tag" href="#">{post.tag}</a><div className="post-actions"><button onClick={()=>setLiked(liked.includes(post.id)?liked.filter(id=>id!==post.id):[...liked,post.id])} className={liked.includes(post.id)?'liked':''}>{liked.includes(post.id)?'♥':'♡'} <span>{post.likes+(liked.includes(post.id)?1:0)}</span></button><button onClick={()=>setShowComments(showComments.includes(post.id)?showComments.filter(id=>id!==post.id):[...showComments,post.id])}>▢ <span>{post.comments} comments</span></button><button onClick={()=>setNotice('Post link copied (preview).')}>↗ <span>Share</span></button><button className="save-btn" onClick={()=>setNotice('Post saved (preview).')}>⌑</button></div>{showComments.includes(post.id)&&<div className="comment-box"><input value={commentDraft[post.id]||''} onChange={e=>setCommentDraft({...commentDraft,[post.id]:e.target.value})} placeholder="Write a comment..."/><button onClick={()=>{if((commentDraft[post.id]||'').trim()){setPosts(posts.map(p=>p.id===post.id?{...p,comments:p.comments+1}:p));setCommentDraft({...commentDraft,[post.id]:''});setNotice('Comment added in this preview.')}}}>Comment</button></div>}</article>)}</div></section>}
        <aside className="right-column"><div className="side-panel"><div className="panel-title"><div><span className="eyebrow">YOUR CIRCLE</span><h3>People to know</h3></div><button onClick={()=>setActive('Explore')}>See all</button></div>{people.map(p=><div className="person-row" key={p.id||personHandle(p)}><Avatar initials={personInitials(p)} color={p.color||'lavender'} small/><div className="person-info"><b>{personName(p)}</b><small>{p.note||personHandle(p)}</small></div><button className={following.includes(personHandle(p))?'follow-btn following':'follow-btn'} onClick={()=>setFollowing(following.includes(personHandle(p))?following.filter(x=>x!==personHandle(p)):[...following,personHandle(p)])}>{following.includes(personHandle(p))?'✓':'+'}</button></div>)}</div><div className="event-card"><div className="event-glow">♫</div><span className="eyebrow">A SPACE FOR YOUR SOUND</span><h3>What’s your<br/>current vibe?</h3><p>Share a track. Find your people. Feel the moment.</p><button onClick={()=>setActive('Music')}>Explore music ↗</button></div><div className="side-panel trending"><div className="panel-title"><div><span className="eyebrow">AROUND UCVERSE</span><h3>Trending now</h3></div></div>{[['01','#MidnightThoughts','2.4k posts'],['02','#CreativeCorner','1.8k posts'],['03','#WeekendMood','986 posts']].map(t=><div className="trend-row" key={t[1]}><span>{t[0]}</span><div><b>{t[1]}</b><small>{t[2]}</small></div><button onClick={()=>setActive('Explore')}>↗</button></div>)}</div><div className="legal">About · Guidelines · Privacy · Terms<br/>© 2026 UCVERSE. Find your people.</div></aside>
      </div>
    </main>
  </div>;
}
export default App;