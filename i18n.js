(() => {
  const exact = {
    'Seu trabalho, conectado.':'Your work, connected.',
    'Visão geral':'Overview','Agenda':'Schedule','Tarefas':'Tasks','Ensino':'Teaching',
    'Projetos':'Projects','Bolsa e evidências':'Scholarship & evidence',
    'Dados salvos neste navegador':'Data saved in this browser',
    'Salvando no servidor...':'Saving to server...','Salvo no servidor':'Saved on server',
    'Conectando ao servidor...':'Connecting to server...',
    'Erro ao salvar; exporte um backup':'Save failed; export a backup',
    'Servidor indisponível; dados locais ativos':'Server unavailable; local data active',
    'ESPAÇO DE TRABALHO PESSOAL':'PERSONAL WORKSPACE','Idioma':'Language',
    'Ir para o conteúdo principal':'Skip to main content',
    'DO PLANO À EVIDÊNCIA':'FROM PLAN TO EVIDENCE',
    'Organize o que você faz.':'Organize what you do.',
    'Mostre o que você constrói.':'Show what you build.',
    'Uma visão única para sua rotina, aulas, projetos de computação e candidatura acadêmica.':'One place for your routine, classes, computing projects, and academic application.',
    'Rotina':'Routine','Pesquisa':'Research','Impacto':'Impact',
    'Tarefas abertas':'Open tasks','Planejamento ativo':'Active planning',
    'Aulas planejadas':'Planned lessons','Aulas ainda não realizadas':'Lessons not yet delivered',
    'Entregas e pesquisa':'Deliverables and research',
    'Resultados':'Outcomes','Evidências registradas':'Recorded evidence',
    'Próximos passos':'Next steps','Ver agenda →':'View schedule →',
    'Projetos em foco':'Projects in focus','Ver projetos →':'View projects →',
    'Como tudo se conecta':'How it fits together',
    '1. Planeje':'1. Plan','Tarefas e datas para sua semana.':'Tasks and dates for your week.',
    '2. Execute':'2. Deliver','Aulas e projetos com entregas claras.':'Lessons and projects with clear deliverables.',
    '3. Registre':'3. Record','Resultados e aprendizados verificáveis.':'Verifiable outcomes and lessons learned.',
    '4. Apresente':'4. Present','Use o resumo como apoio ao CV e à bolsa.':'Use the summary for your CV and scholarship application.',
    'Aulas, prazos, estudo e entregas em uma linha do tempo.':'Lessons, deadlines, study, and deliverables in one timeline.',
    '+ Planejar aula':'+ Plan lesson','Próximos 7 dias':'Next 7 days','Depois':'Later',
    'Pendências vencidas':'Overdue items',
    'As tarefas continuam no coração do Nexus, agora conectadas a uma área e a uma data.':'Tasks remain central to Nexus, now connected to an area and a date.',
    '+ Nova tarefa':'+ New task','Área':'Area','Todas':'All',
    'A fazer':'To do','Em andamento':'In progress','Concluído':'Done',
    'Planeje aulas e registre o que funcionou para as próximas turmas.':'Plan lessons and record what worked for future classes.',
    'Conecte pesquisa, desenvolvimento e entregas concretas.':'Connect research, development, and concrete deliverables.',
    '+ Novo projeto':'+ New project',
    'Transforme trabalho realizado em um histórico claro para seu CV, portfólio e candidatura.':'Turn completed work into a clear record for your CV, portfolio, and application.',
    '+ Registrar resultado':'+ Record outcome','Resultados registrados':'Recorded outcomes',
    'Resumo para candidatura':'Application summary',
    'Texto gerado apenas com dados que você registrou. Revise antes de usar em uma candidatura.':'Generated only from information you entered. Review it before using it in an application.',
    'Copiar resumo':'Copy summary','Seus dados':'Your data',
    'Salvos localmente. Faça uma cópia para não perdê-los se limpar o navegador.':'Saved locally. Keep a backup in case you clear your browser.',
    'Exportar JSON':'Export JSON','Importar JSON':'Import JSON',
    'NEXUS ACADEMIC':'NEXUS ACADEMIC','Novo item':'New item',
    'Cancelar':'Cancel','Salvar':'Save','Excluir':'Delete','Editar':'Edit',
    'Adicione uma tarefa com prazo ou planeje uma aula.':'Add a task with a due date or plan a lesson.',
    'Crie um projeto e vincule tarefas para acompanhar entregas.':'Create a project and link tasks to track deliverables.',
    'Nenhum compromisso para os próximos 7 dias.':'Nothing scheduled for the next 7 days.',
    'Nenhum compromisso futuro registrado.':'No future events recorded.',
    'Nenhuma pendência vencida.':'No overdue items.',
    'Planeje uma aula com tema, turma e data.':'Plan a lesson with a topic, class, and date.',
    'Crie um projeto de ensino, pesquisa ou desenvolvimento.':'Create a teaching, research, or development project.',
    'Defina o objetivo e as entregas deste projeto.':'Define the goal and deliverables for this project.',
    'Registre uma apresentação, produto concluído, feedback ou prêmio com data e contexto.':'Record a presentation, finished product, feedback, or award with its date and context.',
    'Seu resumo aparecerá aqui quando você registrar resultados concretos.':'Your summary will appear when you record concrete outcomes.',
    'Sem data':'No date','Sem descrição':'No description','Turma a definir':'Class to be defined',
    'Turma não informada':'Class not specified','Prioridade alta':'High priority',
    'Média':'Medium','Alta':'High','Baixa':'Low','Nenhum':'None','Planejada':'Planned','Realizada':'Delivered',
    'Marcar planejada':'Mark as planned','Marcar realizada':'Mark as delivered',
    '+ Vincular tarefa':'+ Link task','Comprovação ↗':'Evidence ↗',
    'Tarefa':'Task','Aula':'Lesson','Bolsa':'Scholarship',
    'Título':'Title','Prioridade':'Priority','Prazo':'Due date','Projeto relacionado':'Related project',
    'Detalhes':'Details','Tema da aula':'Lesson topic','Turma':'Class','Data':'Date',
    'Objetivo de aprendizagem':'Learning objective','Materiais ou recursos':'Materials or resources',
    'Participações (não estudantes únicos)':'Attendance count (not unique students)',
    'Feedback e observações após a aula':'Feedback and post-lesson notes',
    'Notas de planejamento':'Planning notes','Nome':'Name','Área de atuação':'Field',
    'Objetivo ou entrega esperada':'Goal or expected deliverable',
    'Pergunta de pesquisa (opcional)':'Research question (optional)',
    'Método de avaliação (opcional)':'Evaluation method (optional)',
    'Referências (opcional)':'References (optional)',
    'Resultado ou conquista':'Outcome or achievement',
    'Contexto e impacto verificável':'Context and verifiable impact',
    'Link de comprovação (opcional)':'Evidence link (optional)',
    'Item atualizado.':'Item updated.','Item adicionado.':'Item added.','Item excluído.':'Item deleted.',
    'Resumo copiado.':'Summary copied.','Não foi possível copiar automaticamente.':'Could not copy automatically.',
    'Dados importados.':'Data imported.','Arquivo inválido ou incompatível.':'Invalid or incompatible file.'
  };
  const originals = new WeakMap();
  let language = localStorage.getItem('nexus.language') === 'en' ? 'en' : 'pt-BR';
  function translate(s) {
    if (exact[s]) return exact[s];
    if (/^Novo (tarefa|aula|projeto|resultado)$/.test(s)) return 'New ' + ({tarefa:'task',aula:'lesson',projeto:'project',resultado:'outcome'}[s.slice(5)]);
    if (/^Editar (tarefa|aula|projeto|resultado)$/.test(s)) return 'Edit ' + ({tarefa:'task',aula:'lesson',projeto:'project',resultado:'outcome'}[s.slice(7)]);
    return s
      .replace(/^Aula · /,'Lesson · ').replace(/^Tarefa · /,'Task · ')
      .replace(/^Projeto: /,'Project: ').replace(/^Materiais: /,'Materials: ')
      .replace(/^Feedback: /,'Feedback: ').replace(/^Pergunta de pesquisa: /,'Research question: ')
      .replace(/^Método: /,'Method: ').replace(/^Referências: /,'References: ')
      .replace(/^Aulas realizadas: /,'Lessons delivered: ')
      .replace(/^Participações registradas nas aulas: /,'Recorded lesson attendance: ')
      .replace(' (não representa estudantes únicos).',' (not unique students).')
      .replace(/^(\d+) de (\d+) tarefas concluídas · (\d+) aulas · (\d+) resultados$/,'$1 of $2 tasks done · $3 lessons · $4 outcomes')
      .replace(/^(\d+) de (\d+) tarefas$/,'$1 of $2 tasks')
      .replace(/^(\d+) participações registradas$/,'$1 attendance records')
      .replace(/^(\d+) prazo\(s\) vencido\(s\)$/,'$1 overdue deadlines');
  }
  function apply(root=document.body) {
    document.documentElement.lang=language;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(!node.parentElement || ['SCRIPT','STYLE','TEXTAREA'].includes(node.parentElement.tagName))continue;
      let record=originals.get(node);
      if(!record || node.nodeValue!==record.lastRendered){
        record={source:node.nodeValue,lastRendered:node.nodeValue};
        originals.set(node,record);
      }
      const source=record.source;
      const trimmed=source.trim();
      if(!trimmed)continue;
      const result=language==='en'?translate(trimmed):trimmed;
      node.nodeValue=source.replace(trimmed,result);
      record.lastRendered=node.nodeValue;
    }
    const selector=document.getElementById('language');
    if(selector)selector.value=language;
  }
  window.NexusI18n={apply,get language(){return language},setLanguage(value){language=value==='en'?'en':'pt-BR';localStorage.setItem('nexus.language',language);const today=document.getElementById('today');if(today)today.textContent=new Date().toLocaleDateString(language,{weekday:'long',day:'numeric',month:'long'});window.NexusRefresh?.();apply()}};
  document.addEventListener('DOMContentLoaded',()=>{document.getElementById('language')?.addEventListener('change',e=>window.NexusI18n.setLanguage(e.target.value));apply()});
})();
