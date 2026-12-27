const { chromium } = require('playwright-core')
const fs = require('fs')
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const test = process.argv.includes('--test')
const hook = process.env.PS5_WEBHOOK?.trim()
const items = [
 ['PSD001-PSDE01835_51-PS5CONSOLEDECL5E','PlayStation®5 console (modelgroep - slim)*'],
 ['PSD001-PSDE01835_51-PS5FORTNIT3TFSFE','PlayStation®5 console - Fortnite® Cobalt Star bundel (modelgroep - slim)*'],
 ['PSD001-PSDE01929_59-PS5CONSOLETBMPGE','PlayStation®5 Console 1 TB - Fortnite Flowering Chaos bundel']
].map(([id,name])=>({name,url:'https://www.playstation.com/api/pdp-redirect/?locale=nl-nl&id='+id,errors:0}))
async function notify(content){
 console.log(content)
 if (test) return true
 try {
  const r=await fetch(hook,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({content,allowed_mentions:{parse:[]}}),signal:AbortSignal.timeout(10000)})
  if(r.ok) return true
  console.error('Discord HTTP',r.status)
 } catch { console.error('Discord onbereikbaar') }
 return false
}
async function inspect(p,item){
 const r=await p.goto(item.url,{waitUntil:'domcontentloaded',timeout:30000})
 if(!r?.ok()) throw Error('HTTP '+r?.status())
 await p.locator('h1:visible').first().waitFor({timeout:15000})
 await sleep(5000)
 const body=await p.locator('body').innerText()
 const heading=await p.locator('h1:visible').innerText()
 if(!p.url().startsWith('https://www.playstation.com/nl-nl/') || heading.trim()!==item.name || !body.includes('Deze console heeft een disksleuf.')) throw Error('Controleer model of discsleuf')
 const info=body.split(item.name)[1]?.trim().slice(0,250) || ''
 if(/^(Niet beschikbaar voor aankoop|Uitverkocht|Niet op voorraad)/i.test(info)) return null
 const button=p.getByRole('button',{name:/^(?=.+ )(?:Toevoegen aan (?:je |de |het )?|In (?:je |de |het )?)?(?:winkelwagen|winkelmandje|winkelwagentje|winkelmand)(?: plaatsen| toevoegen)?$/i}).filter({visible:true})
 if(await button.count()!==1 || !await button.isEnabled() || !/winkel(wagen|mand)/i.test(info) || /pre-order|reserveren/i.test(info)) throw Error('Onbekende koopstatus')
 return button
}

async function run(){
 if(!test && !/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[\w.-]+$/.test(hook||'')) throw Error('Stel PS5_WEBHOOK in bij Actions secrets')
 const state=fs.existsSync('state.json') ? JSON.parse(fs.readFileSync('state.json','utf8')) : {}
 const b=await chromium.launch({channel:process.platform==='win32'?'msedge':'chrome'})
 const report=[]
 try{
 for(const item of items){
 const p=await b.newPage({locale:'nl-NL'})
 try{
 const available=!!await inspect(p,item)
 report.push(item.name+' — '+(available?'koopknop actief':'niet beschikbaar'))
 if(available && !state[item.url] && !await notify('**Op voorraad bij PlayStation Nederland**\n'+item.name+'\n'+item.url+'\nControleer prijs en verzendkosten voordat je bestelt.')) throw Error('Discord niet bereikbaar')
 state[item.url]=available
 }catch(e){report.push(item.name+' — controle mislukt');console.error(e.message.split('\n')[0]);process.exitCode=1}
 finally{await p.close()}
 }
 }finally{await b.close()}
 console.log(report.join('\n'))
 if(process.env.GITHUB_EVENT_NAME==='workflow_dispatch' && !await notify('**PS5-controle vanuit GitHub**\n'+report.join('\n'))) process.exitCode=1
 if(!test) fs.writeFileSync('state.json',JSON.stringify(state))
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
