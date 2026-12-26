import {useMemo,useState} from 'react';
import {courses,plan,fromQuery,query,type Choice,type Settings,gapMinutes} from './planner';
import {searchWalk,baglWalk} from './walk';
import blocks from './major.json';
import rows from './stress.json';
import {playground} from './bagl';
const major=[0,1,3,4],demo=[8,12,11,1];
const diro='https://www.iro.umontreal.ca/~miloszro/conseiller_pedagogique/planner/117520.html';
const days=['Mon','Tue','Wed','Thu','Fri'];
const colours=['#ffa467','#c6b4ed','#a5d7ce','#ead498','#e9b8cb','#abcced'];
const time=(t:number)=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
const weeks=Array.from({length:15},(_,i)=>new Date(Date.UTC(2027,0,4+i*7)));
const date=(d:Date)=>d.toISOString().slice(0,10);
const short=(d:Date)=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
function Week({path,ids}:{path:Choice[];ids:number[]}){
  const [week,setWeek]=useState(1);
  const [selected,selectMeeting]=useState("");
  const blocks=path.flatMap(c=>c.meetings.filter(m=>m.dates.includes(date(new Date(+weeks[week]+m.day*86400000)))).map(m=>({...m,...c})))
    .sort((a,b)=>a.day-b.day||a.start-b.start);
  const describe=(m:typeof blocks[number])=>m.code+' '+m.section+', '+days[m.day]+' '+time(m.start)+'–'+time(m.end);
  const active=blocks.find(m=>describe(m)===selected);
  return <section className="week"><div className="weekhead"><select aria-label="Week beginning" value={week} onChange={e=>{setWeek(+e.target.value);selectMeeting("");}}>
    {weeks.map((w,i)=><option key={i} value={i}>Week of {short(w)}</option>)}</select>
    <span>Montréal time</span></div>
    <div className="weekdays">{days.map((d,i)=><span key={d}>{d} <b>{new Date(+weeks[week]+i*86400000).getUTCDate()}</b></span>)}</div>
    <div className="calendar">
      {Array.from({length:11},(_,i)=><div className="hour" key={i} style={{top:i*100/11+'%'}}><span>{i+8}:30</span></div>)}
      {blocks.map(m=><button type="button" key={describe(m)} title={describe(m)} aria-label={describe(m)}
        aria-pressed={active===m} onClick={()=>selectMeeting(active===m?"":describe(m))}
        style={{left:m.day*20+'%',top:(m.start-510)*100/660+'%',height:(m.end-m.start)*100/660+'%',background:colours[ids.findIndex(id=>courses[id].code===m.code)]}} className="meet">
        <b><span className="subject">{m.code.split(' ')[0]} </span>{m.code.split(' ')[1]}</b>{m.end-m.start>60&&<span>{m.section}</span>}</button>)}
      {!blocks.length&&<div className="emptyweek">{path.length?'No meetings this week':'No timetable matches'}</div>}
    </div>
    <p className="meeting-info" role="status">{active ? describe(active) : ''}</p>
    <details><summary>Schedule details</summary>
      {path.length>0 && <div className="meeting-line"><span>Longest gap this term</span><strong>{gapMinutes(path.flatMap(c=>c.meetings))} min</strong></div>}
      <h3>Meeting times for this week</h3>
      {blocks.map((m,i)=><div className="meeting-line" key={i}><span>{days[m.day]} {time(m.start)}–{time(m.end)}</span><span>{m.code} {m.section}</span></div>)}
    </details>
  </section>;
}
function Stress(){
  const [n,setN]=useState(12);
  const r=rows[n-3];
  return <section><h3>When does the walk save work?</h3>
    <p>Give each course two choices. Both choices for the last course clash with a fixed commitment. A fixed-order search discovers this only at the leaves.</p>
    <label>Synthetic courses<strong>{n}</strong><input type="range" min="3" max="12" value={n} onChange={e=>setN(+e.target.value)}/></label>
    <dl><div><dt>Classical tree vertices</dt><dd>{r.size}</dd></div><div><dt>Walk steps per trial</dt><dd>{r.M-1}</dd></div><div><dt>Steps for 256 trials</dt><dd>{((r.M-1)*256).toLocaleString('en-US')}</dd></div></dl>
    <svg viewBox="0 0 400 174" width="100%" role="img" aria-label="Tree vertices in purple and controlled steps per trial in orange, three to twelve courses">
      {rows.map((a,i)=><g key={i} transform={'translate('+(i*40+4)+',0)'} opacity={i===n-3?1:.65}>
        {[a.size,a.M-1].map((value,j)=><rect key={j} x={j*15} y={140-value/62} width="13" height={value/62} fill={j?'#bd5216':'#51416c'}/>)}
        <text x="14" y="160" fontSize="13" textAnchor="middle">{i+3}</text>
      </g>)}
    </svg>
    <div className="walk-legend"><span style={{color:'#51416c'}}>■ Tree vertices</span><span style={{color:'#a74a17'}}>■ Steps per trial</span></div>
    <p>Checking the last course first rules out both choices at once. Variable ordering can erase the apparent saving. A controlled walk step also costs more than a single constraint test.</p>
    <details><summary>All ten benchmarks</summary><table><thead><tr><th>Courses</th><th>Vertices</th><th>Steps / trial</th><th>P(0)</th></tr></thead><tbody>{rows.map((a,i)=><tr key={i}><td>{i+3}</td><td>{a.size}</td><td>{a.M-1}</td><td>{a.probability.toFixed(4)}</td></tr>)}</tbody></table></details>
  </section>;
}
export function Planner(){
  const [s,update]=useState(()=>fromQuery(location.search));
  const preset=s.ids.join()===major.join()?'major':s.ids.join()===demo.join()?'demo':'custom';
  const [editing,setEditing]=useState(false);
  const [pick,select]=useState(0);
  const offline=location.pathname.endsWith('.html')&&!location.pathname.startsWith('/quantum/');
  function apply(changes:Partial<Settings>){
    const next={...s,...changes};update(next);select(0);
    if(!offline)history.replaceState(null,'',query(next)+'#planner');
  }
  const {tree,answers,space}=useMemo(()=>plan(s),[s]);
  const walk=useMemo(()=>searchWalk(tree),[tree]);
  const {root,answer}=walk;
  const path=tree[answers[pick]]?.path||[];
  const code=tree.length<=32?baglWalk(tree,root.height,root.M):'';
  return <main className="h2lab noise planner">
    <div className="instrument"><div className="h2top">
      <section><h2>Winter 2027 at UdeM</h2>
        <button className="edit-selection" aria-controls="course-settings" aria-expanded={editing} onClick={()=>setEditing(!editing)}>
          {editing?'Close course settings':'Edit courses and preferences'}<span aria-hidden="true">{editing?'−':'+'}</span>
        </button>
        <div id="course-settings" className={editing?'open':''}>
        <select className="preset" aria-label="Course group" value={preset} onChange={e=>apply({ids:e.target.value==='major'?major:demo})}>
          <option value="major">DIRO computer science major</option><option value="demo">Algorithms and quantum computing</option>
          <option disabled value="custom">Custom selection</option>
        </select>
        {preset==='major'&&<div className="diro-note">Winter entry, term 1. Add one block Y or free elective separately.</div>}
        {s.ids.map((id,i)=><div className="course" key={id}>
          <span style={{color:colours[i]}}>{courses[id].code}</span>
          <span>{courses[id].name}</span>
          <button disabled={s.ids.length===1} aria-label={'Remove '+courses[id].code} onClick={()=>apply({ids:s.ids.filter(j=>j!==id)})}>×</button>
        </div>)}
        <div className="course-total">
        {s.ids.length<6&&<select aria-label="Add a course" className="addcourse" value="" onChange={e=>apply({ids:[...s.ids,+e.target.value]})}>
          <option disabled value="">+ Add a course</option>{courses.map((c,i)=>!s.ids.includes(i)&&<option value={i} key={i}>{c.code} — {c.name}</option>)}</select>}
          <span>{s.ids.reduce((sum,i)=>sum+courses[i].credits,0)} credits</span>
        </div>
        <div className="prefs">
          <label>Earliest start<select value={s.early} onChange={e=>apply({early:+e.target.value})}>{[0,510,570,630,690,750].map(t=><option key={t} value={t}>{t?time(t):'Any time'}</option>)}</select></label>
          <label>Longest gap<select value={s.gap} onChange={e=>apply({gap:+e.target.value})}>{[1440,30,60,120,180].map(t=><option key={t} value={t}>{t===1440?'No limit':t+' min'}</option>)}</select></label>
        </div>
        <fieldset><legend>Days off</legend><div className="conflicts">{days.map((d,i)=><button key={d} aria-pressed={!!(s.off&(1<<i))} onClick={()=>apply({off:s.off^(1<<i)})}>{d}</button>)}</div></fieldset>
        </div>
        <div className="weekhead" aria-live="polite">{answers.length?<><button disabled={pick===0} onClick={()=>select(pick-1)}>← Previous</button><span className="plan-choice">Plan {pick+1} of {answers.length}</span><button disabled={pick===answers.length-1} onClick={()=>select(pick+1)}>Next →</button></>:<>No match. <button onClick={()=>apply({early:0,gap:1440,off:0})}>Clear preferences</button></>}</div>
      </section>
      <Week path={path} ids={s.ids}/>
    </div></div>
    <div className="h2body">
      <section><h3>Classical backtracking</h3>
        <p>CSP Solver finds {answers.length} valid {answers.length===1?'plan':'plans'} across {space} combinations. It visits {tree.length} vertices, trying courses with fewer options first. {answers.length?'The first match takes '+(answers[0]+1)+' visits.':'Every branch fails.'}</p>
        {path.length>0&&<><dl>{path.map(c=><div key={c.code}><dt>{c.code}</dt><dd>{c.section.length>1?c.section[0]+' + ':''}{c.section}</dd></div>)}</dl></>}
        {!offline&&<a href={'/csp-solver/visualize.html'+query(s)+'#courses'}>Inspect in CSP Solver →</a>}
      </section>
      <section><h3>Montanaro’s quantum walk</h3>
        <p>{answer===null?'No plan recovered.':'Recovered plan '+(answers.indexOf(answer)+1)+' by testing subtrees.'} The walk checks whether a branch contains a valid timetable. It simulates phase estimation on the same tree.</p>
        <dl><div><dt>Zero-phase probability</dt><dd>{(100*root.probability).toFixed(2)}%</dd></div><div><dt>Detections (96 required)</dt><dd>{root.hits} / 256</dd></div>
          <div><dt>Detection calls</dt><dd>{walk.calls}</dd></div><div><dt>Controlled walk steps</dt><dd>{walk.steps.toLocaleString('en-US')}</dd></div></dl>
        <details><summary>How the simulation works</summary><p>The browser constructs the full tree and computes the distribution once per call. It samples 256 trials with seed 3155. Step counts represent simulated work.</p></details>
        {code&&!offline?<a href={playground(code)}>Recompute the probability in Bagl →</a>:code?<details><summary>Bagl program</summary><pre>{code}</pre></details>:<p>Dense Bagl export is available for trees of up to 32 vertices.</p>}
      </section>
      <Stress/>
      <section><h3>Course catalogue</h3>
        <p>19 courses from UdeM’s Winter 2027 timetable previews. Each plan uses one lecture and one matching numbered section where listed. Meeting times follow published date ranges, rounded to the next minute at closing.</p>
        <p>Check linked sections, holidays, exams, prerequisites and available seats in the student centre before registering. The sample course selection illustrates scheduling only.</p>
        <details className="requirements"><summary>Course requirements and DIRO blocks</summary>
          {s.ids.map(i=>{const c=courses[i];return <p key={i}><b>{c.code} ({c.credits} credits)</b><br/>{(blocks as Record<string,string>)[c.code]||'No matching block'}<br/>{c.requirements}</p>;})}
        </details>
        <p><a href={diro}>DIRO’s Majeure en informatique planner</a> supplies the 2023 course template and block labels. Check your admission year. Credits and requirements come from the course pages.</p>
        <p>{s.ids.map(i=><a key={i} href={courses[i].url} style={{display:'inline-block',marginRight:16}}>{courses[i].code}</a>)}</p>
        <p><a href="https://arxiv.org/abs/1509.02374">Montanaro, Algorithm 2 and subtree search</a></p>
        <a href="#search">Compare with Grover’s exam example →</a>
      </section>
    </div>
  </main>;
}
