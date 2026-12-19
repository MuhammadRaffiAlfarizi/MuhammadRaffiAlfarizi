import {readFileSync,writeFileSync} from 'node:fs'
const owner='MuhammadRaffiAlfarizi'
const read=path=>readFileSync(path,'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
const fixture=process.argv.includes('--fixture')
async function api(path,key,body){
  if(fixture) return JSON.parse(read(key+'.json'))
  const response=await fetch('https://api.github.com'+path,{
    headers:{Authorization:'Bearer '+process.env.GH_TOKEN,'Content-Type':'application/json'},
    ...(body?{method:'POST',body:JSON.stringify(body)}:{})
  })
  if(!response.ok) throw Error(path+' HTTP '+response.status)
  return response.json()
}
const user=await api('/users/'+owner,'user')
const repos=[]
for(let page=1;;page++){
  const batch=await api('/users/'+owner+'/repos?type=owner&per_page=100&page='+page,'repos')
  repos.push(...batch.filter(r=>!r.private && r.owner.login===owner))
  if(batch.length<100 || fixture) break
}
if(!repos.length || user.login!==owner) throw Error('No public profile data')
const query='query($login:String!){user(login:$login){pinnedItems(first:6,types:[REPOSITORY]){nodes{... on Repository{nameWithOwner}}} contributionsCollection{totalCommitContributions contributionCalendar{totalContributions}}}}'
let info
try{
  const res=await api('/graphql','graph',{query,variables:{login:owner}})
  info=res.data?.user
  if(!info) throw Error('No contribution data')
}catch(e){console.warn(e.message)}
const pinned=new Set(info?.pinnedItems?.nodes?.map(n=>n.nameWithOwner)??['Gotemu-MiniProject','TemuKost-MiniProject'].map(n=>owner+'/'+n))
const curated={
  'haven-app':['HAVEN','Report sexual violence on campus'],
  'esport-management-app':['ArenaApp','Manage esports tournaments'],
  'lost-and-found-kampus':['Lost and Found Kampus','Browse lost-and-found listings']
}
const active=repos.filter(r=>r.name!==owner && !r.archived && !r.disabled && r.size>0 && (!r.fork || Object.hasOwn(curated,r.name))).sort((a,b)=>b.pushed_at.localeCompare(a.pushed_at)||a.name.localeCompare(b.name))
const featured=active.filter(r=>!pinned.has(r.full_name) && !/^(news-image-|hidden-spec-|site-generator-speed-|tiny-stack-vm-|test$|MuhammadRaffiAlfarizi_H1D)/i.test(r.name)).slice(0,3)
const langs=new Map()
for(const r of active) if(r.language && !r.fork) langs.set(r.language,(langs.get(r.language)||0)+1)
const languages=[...langs].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,6).map(([l])=>l)
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const clip=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s
const pic=(name,alt)=>'<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/'+name+'-dark.svg"><img width="100%" src="./profile/'+name+'.svg" alt="'+esc(alt)+'"></picture>'
const tracks=featured.map(r=>{
  const [title,desc]=Object.hasOwn(curated,r.name)?curated[r.name]:[r.name,(r.language||'Project')+' · Updated '+r.pushed_at.slice(0,10)]
  return {title,desc,url:r.html_url}
})
tracks.push({title:'Project Map',desc:'Explore my repositories by topic',url:'https://evoluteur.github.io/repo-atlas/?u='+owner})
const cc=info?.contributionsCollection
const stats=[[repos.length,'Public repos'],[repos.reduce((a,r)=>a+r.stargazers_count,0),'Stars'],[user.followers,'Followers']]
if(cc) stats.push([cc.totalCommitContributions,'Commits · 1y'],[cc.contributionCalendar.totalContributions,'Contributions · 1y'])
const latest=active[0]
const last=latest?'Latest push  /  '+clip(latest.name,36)+'  /  '+latest.pushed_at.slice(0,10):''
const location=user.location||'@'+owner
const rows=tracks.map((r,i)=>'<a href="'+esc(r.url)+'">'+pic('track'+i,r.title+' — '+r.desc)+'</a>')
const readme=read('README.md')
const start='<!-- automatic:start -->',end='<!-- automatic:end -->'
if(!readme.includes(start)||!readme.includes(end)) throw Error('Missing profile markers')
const body=[pic('projects','Featured projects')+'<br>\n'+rows.join('<br>\n'),pic('stack','Primary languages — '+languages.join(', ')),pic('activity','GitHub activity')+'<br>\n'+pic('summary',stats.map(([v,k])=>v+' '+k).join(', ')+' — '+last)].join('\n\n')
for(const suffix of ['','-dark']){
  const path=n=>'profile/'+n+suffix+'.svg'
  const accent=suffix?'#d4fa65':'#4844f6',ink=suffix?'#faf9ff':'#17172a',sub=suffix?'#c9ced8':'#42455b'
  const text=(x,y,s,label,color,anchor='middle',weight=700)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-family="Arial,sans-serif" font-weight="'+weight+'" font-size="'+s+'" fill="'+color+'">'+esc(label)+'</text>'
  const svg=(h,b)=>'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="'+h+'" viewBox="0 0 1200 '+h+'">'+b+'</svg>'
  const save=(n,v)=>writeFileSync(path(n),v)
  save('cover',read(path('cover')).replace(/(<text x="5" y="410"[^>]*>)[^<]*/,(_,tag)=>tag+esc(clip(location,28)+'  ·  '+repos.length+' repos')))
  tracks.forEach(({title,desc},i)=>{
    const c=clip(title,23)
    save('track'+i,svg(84,text(2,53,28,'0'+(i+1),suffix?'#a99eff':accent,'start')+
      text(79,53,c.length>17?31:36,c,accent,'start')+text(520,53,29,clip(desc,36),sub,'start',400)+
      '<path d="M1152 56l29 -29m-27 0h27v27" stroke="'+accent+'" stroke-width="4" fill="none"/><path d="M0 83H1200" stroke="'+sub+'" opacity=".35" stroke-width="2"/>'))
  })
  const heading=read(path('stack')).split('d="M0 102H1200"/>')[0]+'d="M0 102H1200"/>'
  const list=languages.join('   /   ')||'No languages detected'
  save('stack',heading+text(600,178,Math.min(39,Math.floor(1800/list.length)),list,accent)+'</svg>')
  save('summary',svg(205,stats.map(([v,k],i)=>{
    const x=(i+.5)*1200/stats.length
    return text(x,78,50,v,accent)+text(x,119,23,k,ink)
  }).join('')+text(600,184,26,last,sub)))
}
const intro=readme.split(start)[0].replace(/(alt="Muhammad Raffi Alfarizi — Web developer and Informatics student at Universitas Jenderal Soedirman)[^"]*"/,(_,p)=>p+', '+esc(location)+'"')
writeFileSync('README.md',intro+start+'\n'+body+'\n'+end+readme.split(end)[1])
console.log('Rendered',tracks.map(t=>t.title),languages,stats)
