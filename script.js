(function(){
  const form = document.getElementById('assignForm');
  const tableBody = document.querySelector('#scheduleTable tbody');
  const exportBtn = document.getElementById('exportCSV');
  const printBtn = document.getElementById('printSchedule');
  const autoBtn = document.getElementById('autoAssign');
  const clearBtn = document.getElementById('clearForm');

  const STORAGE_KEY = 'invig_schedule_v1';
  let assignments = load();

  function render(){
    tableBody.innerHTML = '';
    assignments.sort((a,b)=> (a.date+a.start).localeCompare(b.date+b.start));
    assignments.forEach((a,idx)=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${escapeHtml(a.name)}</td>
        <td>${a.date}</td>
        <td>${a.start}</td>
        <td>${a.end}</td>
        <td>${a.duration} h</td>
        <td>${escapeHtml(a.room)}</td>
        <td>${escapeHtml(a.subject||'')}</td>
        <td class="actions">
          <button data-idx="${idx}" class="btn">Edit</button>
          <button data-remove="${idx}" class="btn">Remove</button>
        </td>
      `;
      tableBody.appendChild(tr);
    });
  }

  function escapeHtml(s){ 
    return String(s||'')
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;'); 
  }

  function load(){
    try{ 
      const raw = localStorage.getItem(STORAGE_KEY); 
      return raw ? JSON.parse(raw) : []; 
    }catch(e){
      return [];
    }
  }

  function save(){ 
    localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments)); 
    render(); 
  }

  // ✅ Removed old year/month/date (2000,0,1)
  function computeEnd(start, duration){
    const [h,m] = start.split(':').map(Number);
    const dt = new Date();
    dt.setHours(h, m, 0, 0);
    dt.setHours(dt.getHours() + Number(duration));
    return dt.toTimeString().slice(0,5);
  }

  form.addEventListener('submit', e=>{
    e.preventDefault();
    const name = form.querySelector('#name').value.trim();
    const date = form.querySelector('#date').value;
    const start = form.querySelector('#startTime').value;
    const duration = form.querySelector('#duration').value;
    const room = form.querySelector('#room').value.trim();
    const subject = form.querySelector('#subject').value.trim();

    if(!name || !date || !start || !duration || !room){  
      alert('Please fill required fields'); 
      return; 
    }

    const end = computeEnd(start, duration);
    assignments.push({name,date,start,end,duration:Number(duration),room,subject});
    save();
    form.reset();
  });

  clearBtn.addEventListener('click', ()=>form.reset());

  tableBody.addEventListener('click', e=>{
    const rem = e.target.closest('button[data-remove]');
    const edt = e.target.closest('button[data-idx]');
    if(rem){ 
      const idx = Number(rem.getAttribute('data-remove')); 
      if(confirm('Remove this assignment?')){ 
        assignments.splice(idx,1); 
        save(); 
      } 
    }
    if(edt){ 
      const idx = Number(edt.getAttribute('data-idx')); 
      const a = assignments[idx];
      form.querySelector('#name').value = a.name;
      form.querySelector('#date').value = a.date;
      form.querySelector('#startTime').value = a.start;
      form.querySelector('#duration').value = a.duration;
      form.querySelector('#room').value = a.room;
      form.querySelector('#subject').value = a.subject;
      assignments.splice(idx,1);
      save();
    }
  });

  exportBtn.addEventListener('click', ()=>{
    if(assignments.length===0){ 
      alert('No assignments to export'); 
      return; 
    }
    const rows = [['Invigilator','Date','Start','End','Duration','Room','Subject']];
    assignments.forEach(a=> 
      rows.push([a.name,a.date,a.start,a.end,a.duration,a.room,a.subject||''])
    );
    const csv = rows.map(r=> 
      r.map(c=> '"' + String(c).replace(/"/g,'""') + '"').join(',')
    ).join('\n');
    const blob = new Blob([csv],{type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); 
    a.href=url; 
    a.download='invigilation_schedule.csv'; 
    document.body.appendChild(a); 
    a.click(); 
    a.remove(); 
    URL.revokeObjectURL(url);
  });

  printBtn.addEventListener('click', ()=>{
    window.print();
  });

  autoBtn.addEventListener('click', ()=>{
    if(assignments.length===0){ 
      alert('Add at least one assignment first (use it as template)'); 
      return; 
    }
    const date = prompt('Auto-assign for which date? (YYYY-MM-DD)', new Date().toISOString().slice(0,10));
    if(!date) return;

    const sample = assignments.slice(0,20);
    const invigNames = Array.from(new Set(sample.map(s=>s.name))).filter(Boolean);
    const rooms = Array.from(new Set(sample.map(s=>s.room))).filter(Boolean);

    if(invigNames.length===0 || rooms.length===0){ 
      alert('Not enough template data (add some names & rooms first)'); 
      return; 
    }

    for(let i=0;i<rooms.length;i++){
      const name = invigNames[i % invigNames.length];
      const start = sample[i%sample.length].start || '09:00';
      const duration = sample[i%sample.length].duration || 3;
      const end = computeEnd(start,duration);
      assignments.push({name,date,start,end,duration,room:rooms[i],subject:''});
    }
    save();
    alert('Auto-distributed '+rooms.length+' rooms. Review and edit if needed.');
  });

  render();
})();

