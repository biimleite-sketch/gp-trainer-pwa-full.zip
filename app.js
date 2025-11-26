(async function(){
  await openDB();
  // Root element
  const root = document.getElementById('app');

  // Load or ask user
  let me = localStorage.getItem('gp_user');
  if(!me){
    // show signup/login
    root.innerHTML = `
      <div style="padding:24px;max-width:420px;margin:60px auto;text-align:center">
        <div style="background:var(--card);padding:18px;border-radius:12px">
          <img src="icons/icon-192.png" style="width:96px;height:96px;margin-bottom:8px"/>
          <h2>Bem-vindo ao GP Trainer</h2>
          <p class="small">Crie sua conta localmente (teste).</p>
          <input id="name" class="input" placeholder="Seu nome" /><br/><br/>
          <input id="email" class="input" placeholder="Email (opcional)" /><br/><br/>
          <button id="create" class="btn">Criar conta</button>
        </div>
      </div>`;

    document.getElementById('create').onclick = async ()=>{
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      if(!name){ alert('Nome é obrigatório'); return; }
      const user = { id: 'u'+(Date.now()), name, email, points:0, photo:null };
      await put('users', user);
      localStorage.setItem('gp_user', user.id);
      me = user.id;
      renderApp();
    };
    return;
  }

  async function renderApp(){
    const user = await get('users', me);
    // UI
    root.innerHTML = `
      <header class="header card">
        <div class="logo" id="homeBtn"><img src="icons/icon-192.png" /><div class="title">GP Trainer</div></div>
        <div class="row" style="gap:12px;align-items:center">
          <div style="text-align:right"><div class="small">Olá</div><strong>${user.name}</strong></div>
          <img id="profilePhoto" src="${user.photo||'icons/icon-192.png'}" class="user-photo" />
        </div>
      </header>

      <div class="container">
        <div class="left-col">
          <div class="card">
            <h3>Perfil</h3>
            <input type="file" id="photoInput" accept="image/*" /><br/><br/>
            <input id="nick" class="input" placeholder="Apelido" value="${user.nick||''}" /><br/><br/>
            <button id="saveProfile" class="btn">Salvar perfil</button>
          </div>

          <div class="card" style="margin-top:12px">
            <h3>Desafios</h3>
            <div id="challengesList"></div>
            <button id="createChallenge" class="btn">Criar desafio</button>
          </div>

          <div class="card" style="margin-top:12px">
            <h3>Ranking</h3>
            <ol id="rankingList"></ol>
          </div>
        </div>

        <div>
          <div class="card" style="margin-bottom:12px">
            <h3>Treino do dia</h3>
            <div id="workoutList"></div>
            <div class="row"><input id="newEx" class="input" placeholder="Adicionar exercício" /><button id="addEx" class="btn">Adicionar</button></div>
          </div>

          <div class="card">
            <h3>Evolução</h3>
            <div class="chart-wrap"><canvas id="chart" width="600" height="160"></canvas></div>
          </div>
        </div>
      </div>

      <div class="bottom-nav" id="mobileNav" style="display:none">
        <button class="nav-btn active">Home</button>
        <button class="nav-btn">Treino</button>
        <button class="nav-btn">Desafios</button>
      </div>
    `;

    // handlers: profile save & photo upload
    document.getElementById('saveProfile').onclick = async ()=>{
      const nick = document.getElementById('nick').value.trim();
      const u = await get('users', me);
      u.nick = nick;
      await put('users', u);
      alert('Perfil salvo');
      renderApp();
    };
    document.getElementById('photoInput').onchange = (e)=>{
      const f = e.target.files[0];
      if(!f) return;
      const r = new FileReader();
      r.onload = async ()=>{
        const u = await get('users', me);
        u.photo = r.result;
        await put('users', u);
        document.getElementById('profilePhoto').src = r.result;
      };
      r.readAsDataURL(f);
    };

    // load workouts
    const workouts = await getAll('workouts');
    const userWorkouts = workouts.filter(w=> w.userId === me) .sort((a,b)=> b.created - a.created);
    const wlist = document.getElementById('workoutList');
    wlist.innerHTML = '';
    userWorkouts.forEach(w=>{
      const div = document.createElement('div'); div.className='workout-item';
      div.innerHTML = `<div style="flex:1"><strong contenteditable data-id="${w.id}" class="w-name">${w.name}</strong>
        <div class="small">Séries: <input class="controls" data-field="series" data-id="${w.id}" value="${w.series}" /> Reps: <input class="controls" data-field="reps" data-id="${w.id}" value="${w.reps}" /> Carga: <input class="controls" data-field="load" data-id="${w.id}" value="${w.load}" />kg</div>
        <div><textarea data-id="${w.id}" class="input" style="margin-top:8px">${w.note||''}</textarea></div></div>
        <div style="margin-left:12px"><button class="btn do" data-id="${w.id}">✓</button><button class="btn" style="background:transparent;border:1px solid var(--gold);color:var(--gold)" data-remove="${w.id}">Remover</button></div>`;
      wlist.appendChild(div);
    });

    // attach edit handlers (auto save)
    document.querySelectorAll('.controls').forEach(inp=>{
      inp.onchange = async (e)=>{
        const id = Number(e.target.dataset.id);
        const field = e.target.dataset.field;
        const v = e.target.value;
        const w = await get('workouts', id);
        w[field] = v;
        await put('workouts', w);
        await recomputePoints();
      };
    });
    document.querySelectorAll('textarea[data-id]').forEach(t=>{
      t.onchange = async (e)=>{ const id=Number(e.target.dataset.id); const w=await get('workouts', id); w.note=e.target.value; await put('workouts', w); };
    });
    document.querySelectorAll('[data-remove]').forEach(b=> b.onclick = async (e)=>{ const id = Number(e.target.getAttribute('data-remove')); const tx = DB.transaction('workouts','readwrite'); tx.objectStore('workouts').delete(id); tx.oncomplete = ()=> renderApp(); });

    document.querySelectorAll('.w-name').forEach(el=> el.onblur = async (e)=>{ const id = Number(e.target.dataset.id); const w = await get('workouts', id); w.name = e.target.textContent; await put('workouts', w); });

    document.querySelectorAll('.do').forEach(b=> b.onclick = async (e)=>{
      const id = Number(e.target.dataset.id);
      const w = await get('workouts', id);
      w.done = (w.done||0) + 1;
      w.lastDone = Date.now();
      await put('workouts', w);
      // add points
      const u = await get('users', me);
      u.points = (u.points||0) + 10;
      await put('users', u);
      await recomputePoints();
      renderApp();
    });

    // add exercise
    document.getElementById('addEx').onclick = async ()=>{
      const name = document.getElementById('newEx').value.trim();
      if(!name) return alert('Digite o nome do exercício');
      const obj = { userId: me, name, series:3, reps:10, load:0, note:'', created: Date.now() };
      await add('workouts', obj);
      document.getElementById('newEx').value = '';
      renderApp();
    };

    // challenges list
    const chs = await getAll('challenges');
    const chList = document.getElementById('challengesList'); chList.innerHTML='';
    chs.forEach(c=>{
      const div = document.createElement('div'); div.style.marginBottom='8px'; div.innerHTML = `<strong>${c.title}</strong><div class="small">${(c.participants||[]).length} inscritos</div><div style="margin-top:6px"><button class="btn join" data-id="${c.id}">Participar</button></div>`;
      chList.appendChild(div);
    });
    document.querySelectorAll('.join').forEach(b=> b.onclick = async (e)=>{
      const id = e.target.dataset.id; const c = await get('challenges', id); c.participants = c.participants || []; if(!c.participants.includes(me)) c.participants.push(me); await put('challenges', c); renderApp();
    });
    document.getElementById('createChallenge').onclick = async ()=>{
      const title = prompt('Título do desafio','Desafio rápido 7 dias');
      if(!title) return;
      const c = { id: 'c'+Date.now(), title, participants:[] };
      await put('challenges', c);
      renderApp();
    };

    // ranking
    const users = await getAll('users');
    const rank = users.sort((a,b)=> (b.points||0)-(a.points||0)).slice(0,10);
    const rankList = document.getElementById('rankingList'); rankList.innerHTML='';
    rank.forEach(u=>{ const li = document.createElement('li'); li.textContent = `${u.name} — ${u.points||0} pts`; rankList.appendChild(li); });

    // chart: workouts per day (simple)
    const allWorkouts = await getAll('workouts');
    // compute last 7 days counts for this user
    const days = Array.from({length:7}).map((_,i)=>{
      const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()- (6-i));
      return {key:d.getTime(), label: d.toLocaleDateString('pt-BR',{day:'2-digit'}) , count:0};
    });
    allWorkouts.filter(w=> w.userId===me && w.lastDone).forEach(w=>{
      const day = new Date(w.lastDone); day.setHours(0,0,0,0); const t = day.getTime();
      const idx = days.findIndex(d=> d.key===t);
      if(idx>=0) days[idx].count++;
    });
    const canvas = document.getElementById('chart');
    const ctx = canvas.getContext('2d');
    // clear
    ctx.clearRect(0,0,canvas.width,canvas.height);
    // draw basic axes
    const pad = 20, w = canvas.width - pad*2, h = canvas.height - pad*2;
    ctx.strokeStyle = '#444'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(pad,pad+h); ctx.lineTo(pad,pad); ctx.lineTo(pad+w,pad); ctx.stroke();
    // draw bars
    const max = Math.max(1, ...days.map(d=>d.count));
    const bw = w/days.length;
    days.forEach((d,i)=>{
      const bh = (d.count/max) * (h-10);
      ctx.fillStyle = '#FFD700';
      ctx.fillRect(pad + i*bw + 6, pad + (h-bh), bw-12, bh);
      ctx.fillStyle = '#ccc'; ctx.font='12px Arial'; ctx.fillText(d.label, pad + i*bw + 10, pad + h + 14);
    });
  } // renderApp

  async function recomputePoints(){
    // simple recompute: sum of done counts per user
    const users = await getAll('users');
    for(const u of users){
      const workouts = (await getAll('workouts')).filter(w=> w.userId===u.id);
      u.points = workouts.reduce((s, w)=> s + (w.done||0)*10, 0);
      await put('users', u);
    }
  }

  // ensure some sample data for library + sample users
  (async ()=>{
    const users = await getAll('users');
    if(users.length===0){
      await put('users', {id:'u1', name:'Aluno Teste', points:0, photo:null});
    }
    const chs = await getAll('challenges');
    if(chs.length===0){
      await put('challenges', {id:'c_sample', title:'30 dias de agachamento', participants:[]});
    }
    const wks = await getAll('workouts');
    if(wks.length===0){
      await add('workouts', {userId: 'u1', name:'Agachamento', series:4, reps:10, load:60, created:Date.now()});
      await add('workouts', {userId: 'u1', name:'Supino', series:4, reps:8, load:50, created:Date.now()});
    }
  })();

  // finally render
  renderApp();

})();