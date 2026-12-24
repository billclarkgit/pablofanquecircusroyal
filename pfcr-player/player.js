(() => {
'use strict';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const fmt=s=>Number.isFinite(s)?`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`:'--:--';
const players=[];const actPanels=[];
const iosVolume=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let volumeContext=null;const volumeNodes=new WeakMap();
function prepareVolume(audio){
 if(!iosVolume)return;
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context)return;
 if(!volumeContext)volumeContext=new Context();
 if(!volumeNodes.has(audio)){
  const gain=volumeContext.createGain();gain.gain.value=playerVolume;
  const source=volumeContext.createMediaElementSource(audio);
  source.connect(gain);gain.connect(volumeContext.destination);volumeNodes.set(audio,gain);
 }
 if(volumeContext.state!=='running')return volumeContext.resume();
}
function applyVolume(audio){
 const gain=volumeNodes.get(audio);
 if(gain){gain.gain.value=playerVolume;audio.volume=1}
 else if(!iosVolume)audio.volume=playerVolume;
}
let playerVolume=0.75;try{const saved=localStorage.getItem('pfcr-volume');if(saved!==null&&Number.isFinite(Number(saved)))playerVolume=Math.max(0,Math.min(1,Number(saved)))}catch{}
const musicRoot=document.getElementById('music-players');
const paneDividers=[];
const splitMin=34,splitMax=72,splitDefault=60;
const clampSplit=value=>Math.max(splitMin,Math.min(splitMax,value));
let splitPercent=splitDefault;
try{const saved=localStorage.getItem('pfcr-pane-width');if(saved!==null&&Number.isFinite(Number(saved)))splitPercent=clampSplit(Number(saved))}catch{}
function setPaneSplit(value,save=false){
 splitPercent=clampSplit(value);
 for(const {pair,divider} of paneDividers){
  pair.style.setProperty('--left-pane',splitPercent.toFixed(2)+'%');
  divider.setAttribute('aria-valuenow',String(Math.round(splitPercent)));
  divider.setAttribute('aria-valuetext',Math.round(splitPercent)+'% left panel width');
 }
 if(save){try{localStorage.setItem('pfcr-pane-width',String(splitPercent))}catch{}}
}
function attachPaneDivider(pair,rightPanelId){
 const divider=el('div','pane-divider');
 divider.tabIndex=0;
 divider.setAttribute('role','separator');
 divider.setAttribute('aria-orientation','vertical');
 divider.setAttribute('aria-label','Resize track list and description panels');
 divider.setAttribute('aria-controls',rightPanelId);
 divider.setAttribute('aria-valuemin',String(splitMin));
 divider.setAttribute('aria-valuemax',String(splitMax));
 divider.title='Drag to resize panels. Double-click to reset. Arrow keys also work.';
 paneDividers.push({pair,divider});
 setPaneSplit(splitPercent);
 let pointer=null;
 function change(event){
  const box=pair.getBoundingClientRect();
  if(box.width>0)setPaneSplit((event.clientX-box.left-pair.clientLeft-divider.offsetWidth/2)/pair.clientWidth*100);
 }
 function stop(){
  if(pointer===null)return;
  pointer=null;
  divider.classList.remove('dragging');
  document.body.classList.remove('resizing-panes');
  setPaneSplit(splitPercent,true);
 }
 divider.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0)return;
  event.preventDefault();
  divider.focus({preventScroll:true});
  pointer=event.pointerId;
  divider.setPointerCapture(pointer);
  divider.classList.add('dragging');
  document.body.classList.add('resizing-panes');
  change(event);
 });
 divider.addEventListener('pointermove',event=>{if(pointer===event.pointerId)change(event)});
 divider.addEventListener('pointerup',event=>{if(pointer===event.pointerId){change(event);stop()}});
 divider.addEventListener('pointercancel',stop);
 divider.addEventListener('lostpointercapture',stop);
 divider.addEventListener('dblclick',()=>setPaneSplit(splitDefault,true));
 divider.addEventListener('keydown',event=>{
  let next;
  if(event.key==='ArrowLeft')next=splitPercent-3;
  else if(event.key==='ArrowRight')next=splitPercent+3;
  else if(event.key==='Home')next=splitMin;
  else if(event.key==='End')next=splitMax;
  else if(event.key==='Enter')next=splitDefault;
  else return;
  event.preventDefault();setPaneSplit(next,true);
 });
 return divider;
}

const actShelf=el('nav','act-shelf');actShelf.setAttribute('aria-label','Browse the Acts');
const shelfGrid=el('div','act-shelf-grid');actShelf.append(shelfGrid);musicRoot.append(actShelf);
const recordingDate=value=>{if(!value)return '—';const d=new Date(value+'T12:00:00Z');return Number.isNaN(d.getTime())?'—':d.toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})};
function coverWithTape(image,comingSoon,kind){
 if(!comingSoon)return image;
 const wrap=el('span','unreleased-cover '+kind+'-cover-wrap');
 const tape=el('span','coming-soon-tape');tape.textContent='Positively Coming!';
 wrap.append(image,tape);return wrap;
}
// Add platform URLs to each Act's platformLinks object when releases are live.
const platformSpecs=[
 {key:'spotify',name:'Spotify',color:'#1ed760',svg:'<path fill="currentColor" d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>'},
 {key:'youtubeMusic',name:'YouTube Music',color:'#ff3347',svg:'<circle cx="12" cy="12" r="11.5" fill="currentColor"/><circle cx="12" cy="12" r="7.6" fill="none" stroke="#fff" stroke-width="1.65"/><path d="M10 7.8v8.4l6.6-4.2z" fill="#fff"/>'},
 {key:'appleMusic',name:'Apple Music',color:'#fa4564',svg:'<rect x="1" y="1" width="22" height="22" rx="5" fill="currentColor"/><path d="M10 7.5l9-2v10.2c0 1.7-1.8 2.8-3.4 2.8-1.6 0-2.5-.9-2.5-2.1 0-1.6 1.6-2.8 3.4-2.8.4 0 .8 0 1.1.2V8.7l-6 1.4v7.1c0 1.7-1.8 2.8-3.4 2.8-1.5 0-2.5-.9-2.5-2.1 0-1.6 1.6-2.8 3.4-2.8.3 0 .6 0 .9.1z" fill="#fff"/>'}
];
function platformBar(act){
 const bar=el('div','platform-bar');bar.setAttribute('aria-label','Music platforms');
 bar.append(el('span','platform-label','Listen on'));
 platformSpecs.forEach(({key,name,color,svg})=>{
  const url=act.platformLinks?.[key];let href=null;
  if(url){try{const parsed=new URL(url);if(parsed.protocol==='https:')href=parsed.href}catch{}}
  const item=el(href?'a':'span','platform-icon');item.style.color=color;
  item.title=href?name:name+' · Link coming soon';
  if(href){item.href=href;item.target='_blank';item.rel='noopener noreferrer';item.setAttribute('aria-label',name+' (opens in a new tab)')}
  else{item.setAttribute('role','img');item.setAttribute('aria-label',name+' · Link coming soon')}
  item.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="36" height="36" shape-rendering="geometricPrecision" aria-hidden="true" focusable="false">'+svg+'</svg>';bar.append(item);
 });
 return bar;
}
window.ALBUM.forEach(act=>{
 const comingSoon=(act.number===2||act.number===3)&&!act.tracks.some(track=>track.available);
 const tile=el('a','act-tile');tile.href=`#music-act-${act.number}`;tile.setAttribute('aria-label',`Act ${act.roman}: ${act.title}${comingSoon?', Positively Coming!':''}`);tile.setAttribute('aria-current',act.number===1?'true':'false');if(act.number===1)tile.classList.add('selected');tile.onclick=event=>{event.preventDefault();if(comingSoon)players.forEach(audio=>audio.pause());actPanels.forEach(({pair,link})=>{const active=link===tile;pair.hidden=!active;link.classList.toggle('selected',active);link.setAttribute('aria-current',active?'true':'false')});const activePair=actPanels.find(({link})=>link===tile)?.pair;activePair?.scrollIntoView({behavior:'smooth',block:'start'});};
 const tileArt=el('img','act-tile-art');tileArt.src=`pfcr-player/act-${act.number}.jpg`;tileArt.alt='';tileArt.width=150;tileArt.height=150;tileArt.loading=act.number>1?'lazy':'eager';tileArt.decoding='async';
 const tileCopy=el('span','act-tile-copy'),tileLabel=el('span','act-tile-label',`ACT ${act.roman}`),tileTitle=el('strong','',act.title),tileCount=el('span','act-tile-count',`${act.tracks.length} songs`);tileCopy.append(tileLabel,tileTitle,tileCount);tile.append(coverWithTape(tileArt,comingSoon,'tile'),tileCopy);shelfGrid.append(tile);
 const section=el('section','act');section.id=`act-${act.number}`;
 const layout=el('div','act-story-layout'),narrative=el('div','narrative');act.narrative.forEach(p=>narrative.append(el('p','',p)));
 const panel=el('div','player');panel.setAttribute('aria-label',`Act ${act.roman} audio player`);
 const info=el('div','act-banner'),img=el('img','act-banner-art');img.src=`pfcr-player/act-${act.number}.jpg`;img.alt=`Circus Royal — Act ${act.roman} album cover`;img.width=800;img.height=800;img.decoding='async';if(act.number>1)img.loading='lazy';const meta=el('div','act-banner-copy'),actLabel=el('p','eyebrow',`Act ${act.roman}`),actTitle=el('h3','',act.title);actLabel.id=`act-${act.number}-label`;actTitle.id=`act-${act.number}-title`;meta.append(actLabel,actTitle,el('p','act-banner-lead',act.lead||act.narrative[0]));const cover=el('div','album-cover');cover.append(coverWithTape(img,comingSoon,'banner'));const caption=el('div','album-cover-caption');caption.setAttribute('aria-hidden','true');const captionText=`ACT ${act.roman} · ${act.title.toUpperCase()}`;caption.textContent=captionText;const ctx=document.createElement('canvas').getContext('2d');if(ctx)ctx.font='400 100px Arial';const units=ctx?ctx.measureText(captionText).width/100+.284*captionText.length:captionText.length*.95;caption.style.setProperty('--caption-units',String(units));cover.append(caption);meta.append(platformBar(act));info.append(cover,meta);
 const audio=document.createElement('audio');audio.preload='none';if(!iosVolume)audio.volume=playerVolume;
 const controls=el('div','controls'),play=el('button','play','▶'),now=el('div','now'),current=el('div'),count=el('small'),prev=el('button','prev'),next=el('button','next'),shuffle=el('button','shuffle'),repeat=el('button','repeat');
 const art=el('img','now-art');art.src=img.src;art.alt='';art.width=48;art.height=48;
 const icons={prev:'<path d="M6 5h3v14H6zm13 0L9 12l10 7z"/>',next:'<path d="M15 5h3v14h-3zM5 5l10 7-10 7z"/>',shuffle:'<path d="M17 3l5 5-5 5V9h-2c-4 0-5 9-11 9H2v-2h2c4 0 5-9 11-9h2zm0 13v-4l5 5-5 5v-4h-2c-2 0-3-1-4-3l1-2c1 2 2 3 3 3zM2 6h2c3 0 5 3 6 5l-1 2C7 10 6 8 4 8H2z"/>',repeat:'<path d="M7 5h11l-3-3 2-1 6 5-6 5-2-1 3-3H7a3 3 0 0 0-3 3v2H2v-2a5 5 0 0 1 5-5zm10 14H6l3 3-2 1-6-5 6-5 2 1-3 3h11a3 3 0 0 0 3-3v-2h2v2a5 5 0 0 1-5 5z"/>'};
 for(const [button,key,label] of [[prev,'prev','Previous track'],[next,'next','Next track'],[shuffle,'shuffle','Shuffle'],[repeat,'repeat','Repeat act']]){button.type='button';button.setAttribute('aria-label',label);button.title=label;button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+icons[key]+'</svg>'}
 shuffle.setAttribute('aria-pressed','false');repeat.setAttribute('aria-pressed','false');let shuffleOn=false,repeatOn=false;play.type=prev.type=next.type='button';play.setAttribute('aria-label','Play recording');play.setAttribute('aria-pressed','false');prev.setAttribute('aria-label','Previous track');next.setAttribute('aria-label','Next track');now.append(art,current,count);const nowInfo=el('div','now-info');nowInfo.append(current,count);now.replaceChildren(art,nowInfo);controls.append(shuffle,prev,play,next,repeat);
 const seek=el('input','seek');seek.type='range';seek.min=0;seek.max=100;seek.step=.1;seek.value=0;seek.disabled=true;seek.setAttribute('aria-label',`Seek within Act ${act.roman} recording`);
 const times=el('div','time'),elapsed=el('span','','0:00'),duration=el('span','','--:--');elapsed.className='time-start';duration.className='time-end';times.append(elapsed,duration);
 const volumeBox=el('div','volume-control'),volumeIcon=el('span','volume-icon'),volume=el('input','volume-slider');
 volumeIcon.setAttribute('aria-hidden','true');volumeIcon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3zm12-1v8a5 5 0 0 0 0-8zm0-4v2a7 7 0 0 1 0 12v2a9 9 0 0 0 0-16z"/></svg>';
 volume.type='range';volume.min=0;volume.max=100;volume.step=1;volume.value=String(Math.round(playerVolume*100));volume.setAttribute('aria-label','Playback volume');
 volume.oninput=()=>{playerVolume=Number(volume.value)/100;players.forEach(applyVolume);document.querySelectorAll('.volume-slider').forEach(v=>{v.value=volume.value});try{localStorage.setItem('pfcr-volume',String(playerVolume))}catch{}};
 volumeBox.append(volumeIcon,volume);
 const status=el('p','status','Recordings will be available when audio files are added.');status.setAttribute('role','status');
 const tableHeader=el('div','track-table-head');['#','Title','Recording','Length',''].forEach((label,i)=>tableHeader.append(el('span',`track-head-col track-head-${['index','title','recording','length','action'][i]}`,label)));const list=el('ol','tracks'),rows=[];let selected=0;const lyricView=el('div','act-lyric-view');lyricView.hidden=true;lyricView.setAttribute('aria-label',comingSoon?'Track description':'Track description and lyrics');function showDetails(i,includeLyrics=false){const track=act.tracks[i];layout.hidden=true;const title=el('h2','',track.title),copy=el('p','detail-description',track.description),parts=[el('p','eyebrow',`Act ${act.roman} · Track ${i+1}`),title,copy];const hasLyrics=includeLyrics&&!comingSoon;lyricView.classList.toggle('has-lyrics',hasLyrics);if(hasLyrics){const lyricsScroll=el('div','lyrics-scroll');lyricsScroll.tabIndex=0;lyricsScroll.setAttribute('role','region');lyricsScroll.setAttribute('aria-label','Scrollable song lyrics');lyricsScroll.append(rows[i].description.querySelector('.song-lyrics').cloneNode(true));parts.push(lyricsScroll)}lyricView.replaceChildren(...parts);lyricView.hidden=false;}
 act.tracks.forEach((track,i)=>{const row=el('li'),line=el('div','track-line'),button=el('button','select-track'),description=el('div','inline-track-story song-notes');button.type='button';
 const story=el('div','song-description');story.append(el('p','',track.description));description.append(story);
 if(!comingSoon){const lyricPanel=el('div','song-lyrics');lyricPanel.append(el('h4','',track.instrumental?'Instrumental':'Lyrics'));
 if(track.instrumental){lyricPanel.append(el('p','instrumental-note','An instrumental performance — no sung lyrics.'))}
 else if(track.lyrics&&track.lyrics.length){track.lyrics.forEach(verse=>{const stanza=el('section','lyric-stanza');if(verse.label)stanza.append(el('h5','',verse.label));stanza.append(el('p','',verse.lines.join('\n')));lyricPanel.append(stanza)})}
 else{lyricPanel.append(el('p','','Lyrics will be added soon.'))}
 description.append(lyricPanel);}description.id=`act-${act.number}-track-${i+1}-description`;description.hidden=true;button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',comingSoon?section.id:description.id);if(comingSoon)button.removeAttribute('aria-expanded');const trackCopy=el('span','track-copy'),trackMeta=el('span','track-meta'),trackLength=el('span','track-length',fmt(track.duration));trackMeta.append(trackLength,el('span','recording-date',track.recordingStatus||`Recorded ${recordingDate(track.recorded)}`));trackCopy.append(el('strong','',track.title),trackMeta);button.append(el('span','',String(i+1).padStart(2,'0')),trackCopy,el('span','track-chevron','⌄'));button.onclick=()=>{if(comingSoon){choose(i);return}if(i!==selected){choose(i);start()}else if(audio.paused){start()}else{showDetails(i,true)}description.hidden=true;button.setAttribute('aria-expanded','false')};line.append(button);if(track.download&&!comingSoon){const link=el('a','download','↓ Download');link.href=track.file;link.download='';line.append(link)}row.append(line,description);list.append(row);rows.push({row,button,description,trackLength})});
 function choose(i,expand=true){audio.pause();selected=(i+act.tracks.length)%act.tracks.length;if(!comingSoon)audio.src=act.tracks[selected].file;current.textContent=act.tracks[selected].title;count.textContent=`Track ${selected+1} of ${act.tracks.length}`;rows.forEach(({row,button,description},j)=>{description.hidden=true;if(!comingSoon)button.setAttribute('aria-expanded','false');row.classList.toggle('active',j===selected);button.setAttribute('aria-current',j===selected?'true':'false')});if(expand)showDetails(selected,false);seek.value=0;seek.disabled=true;elapsed.textContent='0:00';duration.textContent='--:--';status.textContent=comingSoon?'Positively Coming! Select any song to read its description.':act.tracks[selected].available?'Recording ready. Select play to listen.':'Recording not yet added.'}
 async function start(){if(comingSoon)return;players.forEach(other=>{if(other!==audio)other.pause()});status.textContent='Loading recording…';try{let resumed;try{resumed=prepareVolume(audio)}catch(e){status.textContent='Volume unavailable on this device; use device volume buttons.'}const playing=audio.play();if(resumed)await Promise.all([resumed,playing]);else await playing;status.textContent='Now playing.'}catch(e){status.textContent=e.name==='NotAllowedError'?'Select play to begin listening.':'Recording not yet available. Please try another track.'}}
 const coverPlay=el('button','cover-play');coverPlay.type='button';coverPlay.setAttribute('aria-label',`Play Act ${act.roman} from track 1`);coverPlay.title='Play from track 1';cover.append(coverPlay);
 const coverNotice=el('p','cover-play-notice');coverNotice.setAttribute('role','status');coverNotice.hidden=true;meta.append(coverNotice);
 coverPlay.onclick=()=>{choose(0);if(comingSoon||!act.tracks[0].available){coverNotice.textContent='Track 1 recording is not available yet.';coverNotice.hidden=false;return}coverNotice.hidden=true;start()};
 if(comingSoon){play.disabled=prev.disabled=next.disabled=shuffle.disabled=repeat.disabled=true;play.setAttribute('aria-label','Positively Coming!')}play.onclick=()=>audio.paused?start():audio.pause();let shuffleQueue=[];
 function rebuildShuffle(){shuffleQueue=Array.from({length:act.tracks.length},(_,i)=>i).filter(i=>i!==selected);for(let i=shuffleQueue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffleQueue[i],shuffleQueue[j]]=[shuffleQueue[j],shuffleQueue[i]]}}
 function nextIndex(){if(shuffleOn){if(!shuffleQueue.length)rebuildShuffle();return shuffleQueue.shift()??selected}return (selected+1)%act.tracks.length}
 shuffle.onclick=()=>{shuffleOn=!shuffleOn;if(shuffleOn)rebuildShuffle();shuffle.setAttribute('aria-pressed',String(shuffleOn))};
 repeat.onclick=()=>{repeatOn=!repeatOn;repeat.setAttribute('aria-pressed',String(repeatOn))};
 prev.onclick=()=>{if(audio.currentTime>3){audio.currentTime=0;return}choose(selected-1);start()};next.onclick=()=>{choose(nextIndex());start()};

 audio.onplay=()=>{showDetails(selected,true);play.textContent='Ⅱ';play.setAttribute('aria-label','Pause recording');play.setAttribute('aria-pressed','true')};audio.onpause=()=>{play.textContent='▶';play.setAttribute('aria-label','Play recording');play.setAttribute('aria-pressed','false');if(!audio.error&&!comingSoon)status.textContent='Paused.'};audio.onloadedmetadata=()=>{duration.textContent=fmt(audio.duration);if(Number.isFinite(audio.duration)){act.tracks[selected].duration=audio.duration;rows[selected].trackLength.textContent=fmt(audio.duration)}seek.disabled=!Number.isFinite(audio.duration)};audio.ontimeupdate=()=>{elapsed.textContent=fmt(audio.currentTime);if(Number.isFinite(audio.duration)&&audio.duration>0)seek.value=audio.currentTime/audio.duration*100};seek.oninput=()=>{if(Number.isFinite(audio.duration))audio.currentTime=Number(seek.value)/100*audio.duration};audio.onerror=()=>{status.textContent='Recording not yet available. Please try another track.';seek.disabled=true};audio.onended=()=>{if((shuffleOn&&shuffleQueue.length>0)||(!shuffleOn&&selected<act.tracks.length-1)||repeatOn){choose(nextIndex());start()}else{status.textContent='End of this act.';play.textContent='▶'}};
 players.push(audio);panel.append(tableHeader,list);const transport=el('div',comingSoon?'act-transport unreleased-transport':'act-transport');transport.append(now,controls,elapsed,seek,duration,volumeBox,status,audio);layout.append(narrative);section.append(layout,lyricView);panel.id=`music-act-${act.number}`;const pair=el('section','act-music-row');pair.id=`act-workspace-${act.number}`;pair.hidden=act.number!==1;pair.setAttribute('aria-labelledby',`${actLabel.id} ${actTitle.id}`);pair.append(info,panel,section,attachPaneDivider(pair,section.id),transport);actPanels.push({pair,link:tile});document.getElementById('music-players').append(pair);choose(comingSoon?0:Math.max(0,act.tracks.findIndex(track=>track.available)),false);showDetails(selected,false);
});
})();
