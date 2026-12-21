const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const url='http://localhost/nexus-academic/';
const edge='C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

(async()=>{
  const browser=await chromium.launch({executablePath:edge,headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
  const page=await context.newPage();
  const navigate=async view=>{
    if(await page.locator('#sidebar-toggle').getAttribute('aria-expanded')==='false')await page.locator('#sidebar-toggle').click();
    await page.locator(`#nav [data-view=${view}]`).click();
  };
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const initial=await (await context.request.get(url+'api.php')).json();
  assert.equal(initial.tasks.length+initial.lessons.length+initial.projects.length+initial.evidence.length,0,'Test DB must be empty');
  await page.goto(url);
  try {
    await page.waitForFunction(()=>document.querySelector('.sidebar-foot').textContent.includes('Salvo no servidor'),null,{timeout:5000});
  } catch (e) {
    console.log('INIT DEBUG', await page.locator('.sidebar-foot').innerText(), await page.locator('#toast').innerText(), errors);
    throw e;
  }

  await navigate('projects');
  await page.locator('#projects [data-new=project]').click();
  await page.locator('#item-form [name=title]').fill('Educação digital');
  await page.locator('#item-form [name=area]').fill('Pesquisa educacional');
  await page.locator('#item-form [name=goal]').fill('Apoiar aulas de microbiologia');
  await page.locator('#item-form [name=researchQuestion]').fill('O recurso melhora a compreensão dos alunos?');
  await page.locator('#item-form [name=methodology]').fill('Feedback agregado após demonstração');
  await page.locator('#item-form [name=references]').fill('Documentação e literatura sobre ensino de microbiologia');
  await page.locator('#item-form button[type=submit]').click();
  await page.waitForFunction(async()=>{const x=await(await fetch('api.php')).json();return x.projects.length===1});

  await navigate('teaching');
  await page.locator('#teaching [data-new=lesson]').click();
  await page.locator('#item-form [name=title]').fill('Gram: atividade prática');
  await page.locator('#item-form [name=group]').fill('Turma A');
  await page.locator('#item-form [name=date]').fill('2027-02-10');
  await page.locator('#item-form [name=projectId]').selectOption({label:'Educação digital'});
  await page.locator('#item-form [name=materials]').fill('Ilustrações e questionário');
  await page.locator('#item-form [name=attendees]').fill('23');
  await page.locator('#item-form [name=feedback]').fill('Feedback positivo registrado');
  await page.locator('#item-form button[type=submit]').click();
  await page.locator('.lesson-card button').filter({hasText:'Marcar realizada'}).click();
  await page.waitForFunction(async()=>{const x=await(await fetch('api.php')).json();return x.lessons.length===1&&x.lessons[0].done===true});

  await navigate('application');
  await page.locator('#application [data-new=evidence]').click();
  await page.locator('#item-form [name=title]').fill('Demonstração concluída');
  await page.locator('#item-form [name=projectId]').selectOption({label:'Educação digital'});
  await page.locator('#item-form [name=detail]').fill('Apresentação em sala de aula');
  await page.locator('#item-form [name=sourceUrl]').fill('https://example.org/prova');
  await page.locator('#item-form button[type=submit]').click();
  await page.waitForFunction(async()=>{const x=await(await fetch('api.php')).json();return x.evidence.length===1});
  assert.match(await page.locator('#application-summary').innerText(),/23/);

  await page.locator('#language').selectOption('en');
  assert.equal(await page.locator('#page-title').innerText(),'Scholarship & evidence');
  assert.equal(await page.locator('#application h2').first().innerText(),'Scholarship & evidence');
  assert.equal(await page.locator('#evidence-list a').innerText(),'Evidence ↗');
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('.sidebar-foot').textContent.includes('Saved on server'));
  assert.equal(await page.locator('#page-title').innerText(),'Overview');
  assert.equal(await page.locator('#stats .stat strong').nth(1).innerText(),'0');
  assert.equal(await page.locator('#stats .stat strong').nth(2).innerText(),'1');
  await navigate('projects');
  assert.match(await page.locator('.project-card').innerText(),/Research question/);
  await navigate('teaching');
  assert.match(await page.locator('.lesson-card').innerText(),/23 attendance records/);
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:path.join(require('node:os').tmpdir(),'nexus-academic-e2e-mobile.png'),fullPage:true});

  const before=await (await context.request.get(url+'api.php')).json();
  const bad=await context.request.put(url+'api.php',{data:{version:1,revision:before.revision,projects:[{id:'p',title:'x'}],tasks:[{id:'t',title:'x',area:'bad',status:'todo',priority:'medium'}],lessons:[],evidence:[]}});
  assert.equal(bad.status(),422);
  const afterBad=await (await context.request.get(url+'api.php')).json();
  assert.equal(afterBad.revision,before.revision);
  assert.equal(afterBad.projects.length,1);
  assert.deepEqual(errors,[]);

  await page.route('**/api.php', route=>route.request().method()==='PUT'?route.abort('failed'):route.continue());
  await navigate('board');
  await page.locator('#board [data-new=task]').click();
  await page.locator('#item-form [name=title]').fill('Recovery task');
  await page.locator('#item-form button[type=submit]').click();
  await page.waitForFunction(()=>localStorage.getItem('nexusAcademic.pending')==='1');
  await page.unroute('**/api.php');
  page.once('dialog',dialog=>dialog.accept());
  await page.reload();
  await page.waitForFunction(async()=>{const x=await(await fetch('api.php')).json();return x.tasks.length===1});
  const recovered=await (await context.request.get(url+'api.php')).json();
  assert.equal(recovered.tasks[0].title,'Recovery task');

  const clean=await context.request.put(url+'api.php',{data:{version:1,revision:recovered.revision,projects:[],tasks:[],lessons:[],evidence:[]}});
  assert.equal(clean.status(),200);
  assert.equal((await clean.json()).projects.length,0);
  console.log('PASS: WAMP/MariaDB roundtrip, research fields, lesson impact, evidence, English, reload, mobile, invalid transaction, cleanup');
  await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1});
