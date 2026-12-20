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
const pic=(name,alt,width=350)=>'<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/'+name+'-dark.svg"><img width="'+width+'" src="./profile/'+name+'.svg" alt="'+esc(alt)+'"></picture>'
const tracks=featured.map(r=>{
  const [title,desc]=Object.hasOwn(curated,r.name)?curated[r.name]:[r.name,(r.language||'Project')+' · Updated '+r.pushed_at.slice(0,10)]
  return {title,desc,url:r.html_url}
})
tracks.push({title:'Project Map',desc:'Explore my repositories by topic',url:'https://evoluteur.github.io/repo-atlas/?u='+owner})
const cc=info?.contributionsCollection
const stats=[[repos.length,'Public repos'],[repos.reduce((a,r)=>a+r.stargazers_count,0),'Stars'],[user.followers,'Followers']]
if(cc) stats.push([cc.totalCommitContributions,'Commits · 1y'],[cc.contributionCalendar.totalContributions,'Contributions · 1y'])
const latest=repos.filter(r=>r.name!==owner && r.size>0 && !r.fork).sort((a,b)=>b.pushed_at.localeCompare(a.pushed_at))[0]
const last=latest?'Latest push  /  '+clip(latest.name,36)+'  /  '+latest.pushed_at.slice(0,10):''
const location=user.location||'@'+owner

// Self-contained SVGs. Natural image widths let GitHub wrap pairs on small screens.
const readme=read('README.md')
const start='<!-- automatic:start -->',end='<!-- automatic:end -->'
if(!readme.includes(start)||!readme.includes(end)) throw Error('Missing profile markers')
const center=items=>'<p align="center">'+items.join('')+'</p>'
const rows=tracks.map((r,i)=>'<a href="'+esc(r.url)+'">'+pic('track'+i,r.title+' — '+r.desc)+'</a>')
const body=['## Featured projects',center(rows),center([
  pic('stack','Public repositories by primary language — '+languages.map(l=>l+' '+langs.get(l)).join(', ')),
  pic('summary','GitHub activity — '+stats.map(([v,k])=>v+' '+k).join(', ')+' — '+last)
])].join('\n\n')
const svg=(w,h,b)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+b+'</svg>'
const motion=css=>'<style>@media (prefers-reduced-motion:no-preference){'+css+'}</style>'
const rise='@keyframes rise{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}.rise{animation:rise .55s ease-out backwards}'
const coverCSS=motion(rise+
  '@keyframes turn{to{transform:rotate(360deg)}}.record{animation:turn 14s linear infinite}'+
  '@keyframes shine{50%{opacity:.28}}.twinkle{animation:shine 2.3s ease-in-out 2}')
const template=read('scripts/art.svg')
for(const suffix of ['','-dark']){
  const accent=suffix?'#d4fa65':'#4844f6',ink=suffix?'#faf9ff':'#17172a',sub=suffix?'#c9ced8':'#42455b',violet=suffix?'#a99eff':'#4844f6'
  const save=(n,v)=>writeFileSync('profile/'+n+suffix+'.svg',v)
  const text=(x,y,s,label,color=ink,weight=700,anchor='start')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-family="Arial,sans-serif" font-weight="'+weight+'" font-size="'+s+'" fill="'+color+'">'+esc(label)+'</text>'
  const art=template.slice(template.indexOf('>')+1,template.lastIndexOf('</svg>'))
  const name=['Muhammad','Raffi Alfarizi'].map((n,i)=>'<text x="0" y="'+(161+i*100)+'" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="99" letter-spacing="-5" fill="'+accent+'">'+n+'</text>').join('')
  const spark=(x,y,r)=>'<path class="twinkle" fill="'+accent+'" transform="translate('+x+' '+y+') scale('+r+')" d="M0 -1Q.08 -.08 1 0Q.08 .08 0 1Q-.08 .08 -1 0Q-.08 -.08 0 -1"/>'
  save('cover',svg(1200,440,coverCSS+art+spark(22,42,22)+spark(1140,54,32)+spark(1100,27,12)+
    '<text x="60" y="52" font-family="Arial,sans-serif" font-size="26" font-weight="700" fill="'+accent+'" letter-spacing="3">WEB DEVELOPER</text>'+'<g class="rise">'+name+'</g>'+
    text(5,325,32,'Informatics Student',ink)+text(5,366,30,'Universitas Jenderal Soedirman',sub,400)+
    text(5,410,26,clip(location,28)+'  ·  '+repos.length+' repos',violet)))
  tracks.forEach(({title,desc},i)=>{
    const label=clip(title,24)
    save('track'+i,svg(350,87,text(10,34,15,'0'+(i+1),violet)+
      text(45,34,label.length>19?18:21,label,accent)+text(10,63,15,clip(desc,37),sub,400)+
      '<path d="M319 35l14 -14m-14 0h14v14" stroke="'+accent+'" stroke-width="2" fill="none"/><path d="M10 84H338" stroke="'+sub+'" opacity=".28"/>'))
  })
  const header=(title,side)=>text(10,36,23,title)+text(338,34,12,'SIDE '+side,accent,700,'end')+'<path d="M10 50H338" stroke="#655bff" stroke-width="3"/>'
  const bars=languages.map((l,i)=>{
    const y=108+i*28
    return text(10,y,14,clip(l,14))+text(337,y,14,langs.get(l),sub,700,'end')+
      '<rect x="138" y="'+(y-10)+'" width="164" height="9" rx="4" fill="'+violet+'" opacity=".2"/>'+
      '<rect class="bar" x="138" y="'+(y-10)+'" width="'+(164*langs.get(l)/langs.get(languages[0])).toFixed(1)+'" height="9" rx="4" fill="'+(i%2?violet:accent)+'" style="animation-delay:'+i*75+'ms"/>'
  }).join('')
  save('stack',svg(350,270,motion('@keyframes grow{from{transform:scaleX(0)}}.bar{transform-origin:138px 0;animation:grow .8s ease-out backwards}')+
    header('Tech stack','A')+text(10,77,14,'Public projects by primary language',sub,400)+(bars||text(10,125,15,'No languages detected'))))
  const cells=stats.map(([v,k],i)=>{
    const x=i<3?61+113*i:93+(i-3)*164,y=i<3?96:166
    return '<g class="rise" style="animation-delay:'+i*95+'ms">'+text(x,y,30,v,accent,700,'middle')+text(x,y+21,14,k.replace('Contributions · 1y','Contribs · 1y'),ink,700,'middle')+'</g>'
  }).join('')
  const eq=[12,20,9,17,12,23,16,10].map((h,i)=>'<rect class="eq" x="'+(200+i*7)+'" y="'+(36-h)+'" width="4" height="'+h+'" rx="2" fill="'+violet+'" style="animation-delay:-'+i*137+'ms"/>').join('')
  save('summary',svg(350,270,motion(rise+'@keyframes pulse{50%{transform:scaleY(.26)}}.eq{transform-origin:0 36px;animation:pulse .85s ease-in-out 6}')+
    header('GitHub activity','B')+eq+cells+(latest?text(10,222,13,'LATEST PUSH',violet)+text(338,222,13,latest.pushed_at.slice(0,10),sub,400,'end')+text(10,247,16,clip(latest.name,32)):'') ))
}
const intro=readme.split(start)[0].replace(/(alt="Muhammad Raffi Alfarizi — Web developer and Informatics student at Universitas Jenderal Soedirman)[^"]*"/,(_,p)=>p+', '+esc(location)+'"')
writeFileSync('README.md',intro+start+'\n'+body+'\n'+end+readme.split(end)[1])
console.log('Rendered',tracks.map(t=>t.title),languages,stats)

