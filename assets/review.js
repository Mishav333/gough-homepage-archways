(() => {
  const $=(x,el=document)=>el.querySelector(x), $$=(x,el=document)=>Array.from(el.querySelectorAll(x));
  const qs=new URLSearchParams(location.search), root=document.body.dataset.root, route=document.body.dataset.route;
  const normal = s => (s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const slug = s => normal(s).replace(/\s+/g,'-');
  document.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.classList.contains('searchbar')) {
      const args=new URLSearchParams(); for(const [k,v] of new FormData(e.target)) if(String(v).trim()) args.set(k,String(v).trim());
      location.assign(e.target.getAttribute('action')+(args.size?'?'+args:''));
    }
    if(e.target.hasAttribute('data-review-form')) {
      const status=$('.demo-message',e.target); status.hidden=false; status.textContent='This is a design preview. Nothing was sent or saved.';
    }
  },true);
  $$('button[aria-controls]').forEach(button=>{
    const id=button.getAttribute('aria-controls'); if(id==='job-filters') return;
    const panel=document.getElementById(id); if(!panel) return;
    const close=()=>{panel.hidden=true;button.setAttribute('aria-expanded','false');};
    close(); button.addEventListener('click',()=>{
      if(!panel.hidden) return close(); panel.hidden=false; button.setAttribute('aria-expanded','true');
      if (id==='gough-ai-panel') ($('.ai__close',panel)||panel).focus();
    });
    const closeButton=$('.ai__close',panel); if(closeButton) closeButton.addEventListener('click',()=>{close();button.focus();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){close();button.focus();}});
    if(id!=='gough-ai-panel') document.addEventListener('click',e=>{if(!panel.contains(e.target)&&!button.contains(e.target)) close();});
  });
  const chatDest=[['Browse snapshot jobs','jobs/'],['Find a consultant','team/'],['See the salary report','insights/salary-report-2026/'],['Go to contact','contact/']];
  $$('.ai__option').forEach((button,i)=>button.addEventListener('click',()=>{
    const chat=$('.ai__body'); let box=$('.demo-chat-answer',chat); if(!box){box=document.createElement('p');box.className='demo-chat-answer';box.setAttribute('role','status');chat.append(box);}
    const a=document.createElement('a'); a.href=root+chatDest[i][1];a.textContent=chatDest[i][0];a.className='demo-chat-link';box.replaceChildren('Preview only. No message is sent. ',a); a.focus();
  }));
  const cvOrVacancy = route==='/employers' || route==='/candidates';
  if (cvOrVacancy && qs.get('area')) $$('select[name="division"]').forEach(x=>{if([...x.options].some(o=>o.value===qs.get('area'))) x.value=qs.get('area');});
  if(route==='/jobs') {
    const q=$('#job-q'), explorer=$('.explorer'), filters=$('#job-filters'), filterButton=$('.explorer__filterbtn'), groups=$$('fieldset',filters).map(f=>$$('input',f));
    const areaCode = ['','real-estate','property','construction','development'];
    const locCode = ['NSW','VIC','QLD','WA','SA','ACT'];

    const rows=$$('.job-row',explorer).map(el=>{
      const dd=$$('dd',el).map(x=>x.textContent.trim());
      const tags=[el.dataset.state];
      return {el,area:slug($('.division-tag',el)?.textContent),tags,type:normal(dd[2]),text:normal(el.textContent)};
    });
    q.value=qs.get('q')||'';
    groups[0].forEach((it,i)=>it.checked=areaCode[i]===(qs.get('area')||'')); if(!groups[0].some(it=>it.checked)) groups[0][0].checked=true;
    groups[1].forEach((it,i)=>it.checked=(qs.get('location')||'').split(',').includes(locCode[i]));
    const status=$('.explorer__status [role="status"]'), done=$('.filters__done',filters), clear=document.createElement('button'), more=$('.explorer__more'), moreButton=$('button',more);
    let visibleLimit=15;
    clear.type='button';clear.className='demo-filter-clear';clear.textContent='Clear filters';status.after(clear);
    const apply=()=>{
      const area=areaCode[groups[0].findIndex(x=>x.checked)]||'';
      const locations=groups[1].map((it,i)=>it.checked?locCode[i]:null).filter(Boolean);
      const types=groups[2].filter(it=>it.checked).map(it=>normal($('span',it.parentElement).textContent));
      const kw=normal(q.value).split(/\s+/).filter(Boolean); let n=0;
      rows.forEach(x=>{const match=(!area||x.area===area)&&(!locations.length||x.tags.some(t=>locations.includes(t)))&&(!types.length||types.includes(x.type))&&kw.every(t=>x.text.includes(t)); if(match)n++; x.el.hidden=!match||n>visibleLimit;});
      more.hidden=n<=visibleLimit;
      const moreStatus=$('p',more); if(moreStatus) moreStatus.textContent=`Showing ${Math.min(n,visibleLimit)} of ${n} jobs`;
      status.textContent=n ? `${n} ${n===1?'job':'jobs'} in this snapshot` : 'No jobs match. Try a different keyword or clear the filters.';
      const doneText=$('span',done); if(doneText) doneText.textContent=`Show ${n} ${n===1?'job':'jobs'}`;
      clear.hidden=!(area||locations.length||types.length||kw.length);
    };
    clear.addEventListener('click',()=>{q.value=''; groups.flat().forEach(x=>x.checked=false);groups[0][0].checked=true;visibleLimit=15;apply();q.focus();});
    explorer.addEventListener('input',()=>{visibleLimit=15;apply();});
    moreButton.addEventListener('click',()=>{visibleLimit+=15;apply();});
    const toggle=open=>{filters.classList.toggle('is-open',open);filterButton.setAttribute('aria-expanded',String(open));};
    filterButton.addEventListener('click',()=>toggle(filterButton.getAttribute('aria-expanded')!=='true'));
    done.addEventListener('click',()=>{toggle(false);filterButton.focus();});
    apply();
  }
  if(route==='/team') {
    const f=$('.directory__filters'), rows=$$('.directory li[data-area]'), status=$('.directory__status [role="status"]');
    const update=()=>{
      const division=$('#team-division').value, state=$('#team-state').value, q=normal($('#team-q').value); let n=0;
      rows.forEach(row=>{const ok=(!division||row.dataset.area.split(' ').includes(division))&&(!state||row.dataset.city===state)&&(!q||normal($('.person__name',row)?.textContent).includes(q));row.hidden=!ok;if(ok)n++;});
      status.textContent=n?`${n} ${n===1?'person':'people'}`:'No consultants match those filters.';
    }; f.addEventListener('input',update); update();
  }
})();
