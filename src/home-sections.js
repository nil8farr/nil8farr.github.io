export function initHomeSections() {
const onReducedChange = (query, listener) => {
  if (query.addEventListener) query.addEventListener('change', listener);
  else query.addListener(listener);
};

if ('IntersectionObserver' in window && !location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('symptom-icons-enhanced', 'more-typing-enhanced', 'bridge-motion-enabled', 'experience-photo-enabled');
}

/* Complete static copy; a serial edge draw precedes each icon's color change. */
(() => {
  const root = document.documentElement;
  const section = document.querySelector('.problem-icon-steps');
  if (!section) return;
  const rows = [...section.querySelectorAll('.symptoms > li:not(.more)')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const blocks = [document.querySelector('.hero .intro p'), section.querySelector('h2'),
    ...section.querySelectorAll('.two-story p'), section.querySelector('.two-lead'),
    ...rows.map(row => row.querySelector('.symptom-state-copy'))]
    .filter(Boolean).map(node => ({node, elapsed:0, read:false,
      budget:node.textContent.trim().split(/\s+/u).filter(Boolean).length*(node.closest('.problem-icon-steps')?135:300)}));
  const lineBox = node => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0);
    if (!rects.length) return {first:Infinity,last:Infinity};
    return {first:Math.min(...rects.map(r => r.top)),last:Math.max(...rects.map(r => r.bottom))};
  };
  let index = 0, active = null, frame = 0, last = performance.now(), nextReady = 0;
  const completeAll = () => {
    cancelAnimationFrame(frame); frame = 0; active = null;
    rows.forEach(row => { row.classList.add('icon-instant'); row.dataset.iconState = 'on'; });
    index = rows.length;
    root.classList.remove('symptom-icons-enhanced');
  };
  if (reduced.matches || !root.classList.contains('symptom-icons-enhanced')) {
    completeAll(); return;
  }
  rows.forEach(row => { row.dataset.iconState = 'off'; });
  const wake = () => { if (!frame && index < rows.length) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  const tick = now => {
    frame = 0;
    if (document.hidden) return;
    const delta = Math.min(64, Math.max(0, now-last)); last = now;
    let reading = false, available = delta;
    for (const block of blocks) {
      if (block.read) continue;
      const box = lineBox(block.node);
      if (box.last < innerHeight*.5) { block.read = true; continue; }
      if (box.first >= innerHeight*.25 && box.first <= innerHeight*.75) {
        block.elapsed += available; available = 0;
        block.read = block.elapsed >= block.budget;
        if (block.read) continue;
        reading = !block.read;
      }
      break;
    }
    if (active && active.stage === 'edge' && now-active.started >= 350) {
      active.row.dataset.iconState = 'lighting'; active.stage = 'icon'; active.started = now;
    } else if (active && active.stage === 'icon' && now-active.started >= 350) {
      active.row.dataset.iconState = 'on'; active = null; index++; nextReady = now+100;
    }
    while (!active && index < rows.length) {
      const row = rows[index], rect = row.getBoundingClientRect();
      // Retain v16's instant final state for cards already passed offscreen.
      if (rect.bottom <= 0) {
        row.classList.add('icon-instant'); row.dataset.iconState = 'on'; index++; continue;
      }
      if (now < nextReady) break;
      const text = row.querySelector('.symptom-state-copy');
      const position = blocks.findIndex(block => block.node === text);
      const precedingRead = blocks.slice(0, position).every(block => block.read);
      const first = lineBox(text).first;
      if (!precedingRead || first > innerHeight*.75 || rect.top >= innerHeight || rect.bottom <= 0) break;
      row.dataset.iconState = 'edge'; active = {row,stage:'edge',started:now};
    }
    if (index < rows.length && (active || reading || now < nextReady)) frame = requestAnimationFrame(tick);
  };
  addEventListener('scroll', wake, {passive:true});
  addEventListener('resize', wake);
  document.addEventListener('visibilitychange', wake);
  onReducedChange(reduced, () => { if (reduced.matches) completeAll(); });
  const observer = new IntersectionObserver(wake, {rootMargin:'-25% 0px -25% 0px'});
  [...blocks.map(block => block.node), ...rows].forEach(node => observer.observe(node));
  wake();
})();


/* The only live-typed copy is the concluding more-symptoms line. */
(() => {
  const root=document.documentElement;
  if (!root.classList.contains('more-typing-enhanced')) return;
  const row=document.querySelector('.symptoms > li.more');
  const source=row.querySelector('.more-source'),ink=row.querySelector('.more-ink');
  const track=row.querySelector('.more-type-track');
  const lastCard=document.querySelectorAll('.symptoms > li:not(.more)')[2];
  const full=source.textContent;
  const chars=typeof Intl.Segmenter==='function'
    ? [...new Intl.Segmenter('fa',{granularity:'grapheme'}).segment(full)].map(x=>x.segment)
    : Array.from(full);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,started=0,count=0,observer=null,watch=null;
  const finish=reason=>{
    cancelAnimationFrame(frame);frame=0;
    ink.textContent=full;count=chars.length;
    row.dataset.moreState='done';row.dataset.moreReason=reason;
    observer?.disconnect();watch?.disconnect();
  };
  const tick=now=>{
    frame=0;
    if(row.dataset.moreState!=='typing')return;
    const rect=row.getBoundingClientRect();
    if(rect.bottom<=0||rect.top>=innerHeight){finish('left-view');return;}
    if(document.hidden)return;
    const next=Math.max(count,Math.min(chars.length,Math.floor((now-started)/25)));
    if(next!==count){count=next;ink.textContent=chars.slice(0,count).join('');}
    if(count===chars.length){finish('typed');return;}
    frame=requestAnimationFrame(tick);
  };
  const attempt=()=>{
    if(row.dataset.moreState==='done')return;
    if(reduced.matches){finish('reduced-motion');return;}
    const rect=row.getBoundingClientRect();
    if(rect.bottom<=0){finish('passed');return;}
    if(row.dataset.moreState==='typing'){
      if(!frame&&!document.hidden){started=performance.now()-count*25;frame=requestAnimationFrame(tick);}
      return;
    }
    if(lastCard.dataset.iconState!=='on'||document.hidden)return;
    if(track.getBoundingClientRect().top>innerHeight*.75||rect.top>=innerHeight)return;
    row.dataset.moreState='typing';started=performance.now();frame=requestAnimationFrame(tick);
  };
  observer=new IntersectionObserver(attempt,{rootMargin:'-25% 0px -25% 0px'});
  observer.observe(row);
  watch=new MutationObserver(attempt);
  watch.observe(lastCard,{attributes:true,attributeFilter:['data-icon-state']});
  addEventListener('scroll',attempt,{passive:true});
  addEventListener('resize',attempt);
  document.addEventListener('visibilitychange',attempt);
  onReducedChange(reduced,attempt);
  attempt();
})();


/* Copy is readable in every state. */
(() => {
  const root=document.documentElement,bridge=document.querySelector('.bridge-direction');
  if(!root.classList.contains('bridge-motion-enabled'))return;
  const text=bridge.querySelector('.bridge-statement'),first=text.querySelector('.l1');
  const footer=document.querySelector('.symptoms>li.more');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let frame=0,started=0;
  const finish=reason=>{
    bridge.classList.add('bridge-instant');bridge.dataset.bridgeState='done';
    bridge.dataset.bridgeReason=reason;cancelAnimationFrame(frame);frame=0;
  };
  const tick=now=>{
    frame=0;
    if(bridge.dataset.bridgeState==='done')return;
    const rect=text.getBoundingClientRect(),top=first.getBoundingClientRect().top;
    if(reduced.matches){finish('reduced-motion');return;}
    if(rect.bottom<=0){finish('passed');return;}
    if(bridge.dataset.bridgeState==='waiting'){
      const ready=footer.dataset.moreState==='done'&&top>=innerHeight*.25&&top<=innerHeight*.75&&!document.hidden;
      if(ready){bridge.dataset.bridgeState='select';started=now;}
    }else{
      if(rect.top>=innerHeight){finish('left-view');return;}
      const elapsed=now-started;
      if(elapsed>=2100){bridge.dataset.bridgeState='done';return;}
      if(elapsed>=1300)bridge.dataset.bridgeState='highlight';
      else if(elapsed>=700)bridge.dataset.bridgeState='strike';
    }
    frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);
  onReducedChange(reduced,()=>{if(reduced.matches)finish('reduced-motion');});
})();



/* One photo-only transform, triggered after the heading and inside the reading band. */
(() => {
  const section=document.querySelector('#why.experience-editorial');
  if(!section)return;
  const photo=section.querySelector('.experience-portrait'),slot=section.querySelector('.experience-photo-slot');
  if(!photo||!slot)return;
  const heading=section.querySelector('h2'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let frame=0,timer=0,started=false,done=false;
  const finish=reason=>{
    done=true;cancelAnimationFrame(frame);clearTimeout(timer);frame=0;
    section.dataset.photoState='done';section.dataset.photoReason=reason;
    removeEventListener('scroll',wake);removeEventListener('resize',wake);
    document.removeEventListener('visibilitychange',wake);
  };
  const attempt=()=>{
    frame=0;if(done||document.hidden)return;
    const rect=slot.getBoundingClientRect(),center=rect.top+rect.height/2;
    if(reduced.matches){finish('reduced-motion');return;}
    if(rect.bottom<=0){finish('passed');return;}
    if(started)return;
    if(heading.getBoundingClientRect().bottom>innerHeight*.35||center<innerHeight*.25||center>innerHeight*.70)return;
    // Flush the visible tilted pose before the only transition starts.
    getComputedStyle(photo).transform;
    started=true;section.dataset.photoState='straightening';
    timer=setTimeout(()=>finish('completed'),1250);
  };
  const wake=()=>{if(!done&&!frame)frame=requestAnimationFrame(attempt);};
  if(reduced.matches||!document.documentElement.classList.contains('experience-photo-enabled')){finish('static');return;}
  section.dataset.photoState='waiting';
  addEventListener('scroll',wake,{passive:true});addEventListener('resize',wake);
  document.addEventListener('visibilitychange',wake);
  onReducedChange(reduced,()=>{if(reduced.matches)finish('reduced-motion');});
  photo.addEventListener('transitionend',event=>{if(event.propertyName==='transform')finish('completed');});
  wake();
})();
}
