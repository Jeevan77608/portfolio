(() => {
  const sections = [...document.querySelectorAll('.scene')];
  const clips = sections.map(s => s.querySelector('video'));
  const navigation = document.querySelector('.bar');
  const menu = document.querySelector('.menu');
  const controls = document.querySelector('#motion');
  const dots = document.querySelector('.steps');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches, active = -1, queued = false, token = 0;
  const shortcuts = sections.map(section => {
    const link = document.createElement('a');
    link.href = '#' + section.id;
    link.setAttribute('aria-label', section.dataset.title);
    dots.append(link);
    return link;
  });
  function toggleMenu(open) {
    navigation.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
  }
  menu.addEventListener('click',()=>toggleMenu(!navigation.classList.contains('open')));
  document.addEventListener('click',event=>{
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown',event=>{
    if (event.key==='Escape' && navigation.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  const choices = document.querySelectorAll('.switch button');
  choices.forEach(button=>button.addEventListener('click',()=>{
    choices.forEach(option=>{
      option.setAttribute('aria-pressed',String(option===button));
      document.getElementById(option.getAttribute('aria-controls')).hidden=option!==button;
    });
  }));
  function reflectState(){
    controls.title = paused?'Play wallpapers':'Pause wallpapers';
    controls.setAttribute('aria-label',controls.title);
    controls.classList.toggle('paused',paused);
  }
  function playCurrent(){
    const request = ++token;
    const current = clips[active];
    clips.forEach(clip=>{
      if(clip!==current || paused || document.hidden) clip.pause();
    });
    reflectState();
    if(!current || paused || document.hidden)return;
    if(!current.hasAttribute('src'))current.src=current.dataset.src;
    current.muted=true;
    current.play().catch(error=>{
      if(request!==token || error.name==='AbortError')return;
      if(error.name==='NotAllowedError')paused=true;
      else current.classList.add('unavailable');
      reflectState();
    });
  }
  clips.forEach((clip,index)=>{
    clip.muted=true;
    clip.autoplay=false;
    clip.addEventListener('playing',()=>{
      if(index!==active || paused || document.hidden)clip.pause();
    });
    clip.addEventListener('error',()=>{
      clip.classList.add('unavailable');
      clip.parentElement.style.backgroundImage='url("'+clip.poster+'")';
    });
  });
  function update(){
    queued=false;
    const line=innerHeight*.5;
    const index=sections.findIndex(section=>{
      const bounds=section.getBoundingClientRect();
      return bounds.top<=line && bounds.bottom>line;
    });
    if(index===active || index<0)return;
    active=index;
    const section=sections[index];
    document.documentElement.style.setProperty('--accent',section.style.getPropertyValue('--color'));
    navigation.querySelectorAll('a:not(.brand)').forEach(link=>{
      if(link.hash==='#'+section.dataset.nav)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    shortcuts.forEach((item,i)=>{
      if(i===index)item.setAttribute('aria-current','location');
      else item.removeAttribute('aria-current');
    });
    playCurrent();
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(update)}}
  controls.addEventListener('click',()=>{
    paused=!paused;
    playCurrent();
  });
  reduced.addEventListener('change',()=>{paused=reduced.matches;playCurrent()});
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  window.addEventListener('pageshow',()=>{update();playCurrent()});
  document.addEventListener('visibilitychange',playCurrent);
  if(window.ResizeObserver){
    const observer=new ResizeObserver(schedule);
    sections.forEach(s=>observer.observe(s));
  }
  update();
})();
