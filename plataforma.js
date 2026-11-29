// Contas vendidas (só o dono da plataforma): cria a conta Admin de cada cliente e escolhe
// os módulos, as vagas de SDR e Closer, a validade e se está ativa.
// Banco: jadem-banco/005_venda_modulos.sql · Conta nova: função jadem-usuarios (acao nova_conta).
import {MODULOS,nomeModulo} from './modulos.js';
import {paraEmail,usuarioValido,mostrarLogin} from './usuario.js';
let C,contas=null,carregando=false,erro='',modal=null;
const E=x=>C.esc(x);
const SITE='https://jadem-crm.vercel.app';
const PADRAO=['funil','ligacoes','agenda'];
const hoje=()=>new Date().toISOString().slice(0,10);
const dataBR=d=>d?new Date(String(d).length===10?d+'T12:00:00':d).toLocaleDateString('pt-BR'):'—';
const situacao=c=>!c.ativo?['Suspensa','off']:c.validade&&c.validade<hoje()?['Vencida','off']:['Ativa','on'];
const vaga=(n,l)=>l==null?n+' · sem limite':n+' de '+l;

export function setupPlataforma(ctx){C=ctx;document.addEventListener('click',clicou);document.addEventListener('submit',enviou)}

async function carregar(){
 if(carregando)return;carregando=true;
 const r=await C.db.rpc('jadem_plataforma_contas');carregando=false;
 if(r.error){erro=r.error.message;contas=[]}else{erro='';contas=r.data||[]}
 C.render();
}
async function funcao(body){
 const r=await C.db.functions.invoke('jadem-usuarios',{body});
 let j=r.data;if(r.error){try{j=await r.error.context?.json()}catch(e){}}
 if(!j||!j.ok)throw Error(j?.erro||r.error?.message||'A função jadem-usuarios não respondeu.');
 return j;
}

export function plataformaView(){
 const titulo=(extra='')=>C.title('Contas vendidas','Cada cliente tem a conta dele, com os dados separados dos seus. Você escolhe os módulos e quantos SDR e Closer ele pode ter.',extra);
 if(!C.state.licenca?.plataforma)return titulo()+'<div class="notice">Só o dono do JADEM vê esta tela.</div>';
 if(contas===null){carregar();return titulo()+'<div class="card"><div class="cardbody">Carregando as contas…</div></div>'}
 const ativas=contas.filter(c=>situacao(c)[1]==='on'),soma=k=>contas.reduce((s,c)=>s+Number(c[k]||0),0);
 const kpi=(l,n)=>'<div class="card kpi"><div class="metric-label">'+E(l)+'</div><div class="metric-value">'+E(n)+'</div></div>';
 return titulo('<button class="btn outline" data-plat="recarregar">Atualizar</button><button class="btn primary" data-plat="nova">'+C.ic('plus')+' Nova conta de cliente</button>')
 +(erro?'<div class="notice">Não consegui ler as contas: '+E(erro)+'</div>':'')
 +'<div class="grid4" style="margin-bottom:18px">'+kpi('Contas',contas.length)+kpi('Ativas',ativas.length)+kpi('SDRs ativos',soma('sdr_ativos'))+kpi('Leads nas contas',soma('leads'))+'</div>'
 +'<div class="card"><div class="sectionhead"><h2>Clientes</h2><span>'+contas.length+' conta(s)</span></div>'
 +(contas.length?'<div class="tablewrap"><table class="datatable"><thead><tr><th>Empresa</th><th>Login do Admin</th><th>Módulos</th><th>SDR</th><th>Closer</th><th>Leads</th><th>Último acesso</th><th>Situação</th><th></th></tr></thead><tbody>'
  +contas.map(c=>{const [st,cls]=situacao(c);return '<tr><td><strong>'+E(c.empresa||'—')+'</strong>'+(c.observacao?'<span class="secondtext">'+E(c.observacao)+'</span>':'')+(c.validade?'<span class="secondtext">Válida até '+dataBR(c.validade)+'</span>':'')+'</td>'
   +'<td>'+E(mostrarLogin(c.admin_email||''))+'</td>'
   +'<td><div class="plan-chips sm">'+((c.modulos||[]).length?(c.modulos||[]).map(m=>'<span class="plan-chip on">'+E(nomeModulo(m))+'</span>').join(''):'<span class="secondtext">Só a base</span>')+'</div></td>'
   +'<td>'+E(vaga(c.sdr_ativos,c.limite_sdr))+'</td><td>'+E(vaga(c.closer_ativos,c.limite_closer))+'</td><td>'+E(c.leads)+'</td>'
   +'<td>'+(c.ultimo_acesso?C.fmt(c.ultimo_acesso,{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'Nunca entrou')+'</td>'
   +'<td><span class="plan-chip '+cls+'">'+st+'</span></td>'
   +'<td><div class="flexrow"><button class="btn outline sm" data-plat="editar:'+E(c.owner_id)+'">Editar</button><button class="btn outline sm" data-plat="senha:'+E(c.owner_id)+'">Nova senha</button><button class="btn '+(c.ativo?'danger':'primary')+' sm" data-plat="ativo:'+E(c.owner_id)+'">'+(c.ativo?'Suspender':'Reativar')+'</button></div></td></tr>'}).join('')
  +'</tbody></table></div>':'<div class="feature-empty">Nenhuma conta de cliente ainda. Clique em "Nova conta de cliente".</div>')+'</div>'
 +'<div class="card" style="margin-top:18px"><div class="sectionhead"><h2>O que dá para vender</h2></div><div class="cardbody"><div class="plan-info">'
 +MODULOS.map(m=>'<div><strong>'+E(m.nome)+'</strong><p class="note">'+E(m.desc)+'</p></div>').join('')+'</div>'
 +'<p class="note" style="margin-top:12px">Sempre incluído (a base): lista de leads, empresas, pessoas, tarefas, atividades, importação de planilhas, equipe com SDR e Closer e os painéis de Gestão, SDR e Closer. Conta suspensa ou vencida fica bloqueada no banco (a equipe dela também), e os dados voltam ao reativar.</p></div></div>';
}

function formulario(c){
 const nova=!c;c=c||{modulos:PADRAO,limite_sdr:3,limite_closer:1,ativo:true};
 const n=(nome,rot,v)=>'<div class="field"><label>'+rot+'</label><input name="'+nome+'" type="number" min="0" max="999" step="1" value="'+(v==null?'':E(v))+'" placeholder="Sem limite"></div>';
 return '<form id="platForm" class="featureform"><div class="formgrid">'
 +C.inp('empresa','Empresa do cliente',c.empresa||'','text',true,true)
 +(nova?C.inp('nome','Nome do responsável (o Admin)','','text',false,true)+C.inp('login','Login do Admin: usuário ou e-mail','','text',false,true):'')
 +'<div class="field wide"><label>Módulos comprados</label><div class="plan-pick">'+MODULOS.map(m=>'<label class="squared-input" title="'+E(m.desc)+'"><input type="checkbox" name="mod" value="'+m.id+'" '+((c.modulos||[]).includes(m.id)?'checked':'')+'> <span><b>'+E(m.nome)+'</b><small>'+E(m.desc)+'</small></span></label>').join('')+'</div></div>'
 +n('limite_sdr','Vagas de SDR',c.limite_sdr)+n('limite_closer','Vagas de Closer',c.limite_closer)
 +'<div class="field"><label>Válida até (vazio = sem prazo)</label><input name="validade" type="date" value="'+E(c.validade||'')+'"></div>'
 +(nova?'':'<div class="field"><label class="squared-input" style="margin-top:26px"><input type="checkbox" name="ativo" '+(c.ativo?'checked':'')+'> Conta ativa</label></div>')
 +C.area('observacao','Observação (só você vê: plano, valor, contato)',c.observacao||'')
 +'</div><div class="formfooter"><button type="button" class="btn neutral" data-plat="fechar">Cancelar</button><button class="btn primary" type="submit">'+(nova?'Criar conta':'Salvar')+'</button></div></form>';
}

export function plataformaOverlay(){
 if(!modal||!C.state.licenca?.plataforma)return '';
 const caixa=(t,corpo)=>'<div class="featureoverlay"><div class="featuremodal"><div class="featureheader"><h2>'+E(t)+'</h2><button class="btn neutral sm" data-plat="fechar">Fechar</button></div><div class="featurebody">'+corpo+'</div></div></div>';
 if(modal.tipo==='senha'){
  const msg='Seu acesso ao JADEM CRM'+(modal.empresa?' ('+modal.empresa+')':'')+':\n'+SITE+'\nLogin: '+mostrarLogin(modal.email)+'\nSenha temporária: '+modal.senha+'\nNo primeiro acesso o JADEM pede para você criar a sua senha.';
  modal.msg=msg;
  return caixa('Acesso do cliente','<p>Envie ao cliente. Esta senha não aparece de novo (se perder, use "Nova senha").</p>'
   +'<pre class="plan-msg">'+E(msg)+'</pre><div class="flexrow"><button class="btn primary sm" data-plat="copiar">Copiar mensagem</button></div>');
 }
 if(modal.tipo==='nova')return caixa('Nova conta de cliente','<p class="note" style="margin-top:0">O cliente entra como Admin da conta dele: cadastra os leads, a equipe (dentro das vagas) e escolhe o que o SDR vê. Os dados dele ficam separados dos seus.</p>'+formulario(null));
 const c=(contas||[]).find(x=>x.owner_id===modal.id);if(!c)return '';
 return caixa('Editar: '+(c.empresa||mostrarLogin(c.admin_email||'')),formulario(c));
}

async function clicou(e){
 const b=e.target.closest('[data-plat]');if(!b)return;
 const [acao,id]=b.dataset.plat.split(':');
 if(acao==='fechar'){modal=null;C.render();return}
 if(acao==='recarregar'){contas=null;C.render();return}
 if(acao==='nova'){modal={tipo:'nova'};C.render();return}
 if(acao==='editar'){modal={tipo:'editar',id};C.render();return}
 if(acao==='copiar'){try{await navigator.clipboard.writeText(modal?.msg||'');C.toast('Mensagem copiada.')}catch(err){C.toast('Não deu para copiar: selecione o texto.')}return}
 const c=(contas||[]).find(x=>x.owner_id===id);if(!c)return;
 if(acao==='ativo'){
  if(c.ativo&&!confirm('Suspender '+(c.empresa||'esta conta')+'? O cliente e a equipe dele deixam de entrar até você reativar. Nada é apagado.'))return;
  const r=await C.db.from('jadem_licencas').update({ativo:!c.ativo,updated_at:new Date().toISOString()}).eq('owner_id',id);
  if(r.error)C.toast(r.error.message);else{C.toast(c.ativo?'Conta suspensa.':'Conta reativada.');contas=null;C.render()}
  return;
 }
 if(acao==='senha'){
  if(!confirm('Gerar uma senha nova para '+mostrarLogin(c.admin_email||'')+'? A senha atual deixa de funcionar.'))return;
  b.disabled=true;
  try{const j=await funcao({acao:'resetar',email:c.admin_email});modal={tipo:'senha',email:j.email,senha:j.senha,empresa:c.empresa};C.render()}
  catch(err){C.toast(err.message)}finally{b.disabled=false}
 }
}

async function enviou(e){
 if(e.target.id!=='platForm')return;e.preventDefault();e.stopPropagation();
 const f=e.target,btn=f.querySelector('[type=submit]'),fd=new FormData(f);
 const num=k=>{const v=String(fd.get(k)||'').trim();return v===''?null:Math.max(0,Math.min(999,parseInt(v,10)||0))};
 const dados={empresa:String(fd.get('empresa')||'').trim(),modulos:fd.getAll('mod'),limite_sdr:num('limite_sdr'),limite_closer:num('limite_closer'),
  validade:String(fd.get('validade')||'')||null,observacao:String(fd.get('observacao')||'').trim()||null};
 btn.disabled=true;
 try{
  if(!dados.empresa)throw Error('Informe a empresa do cliente.');
  if(modal.tipo==='nova'){
   const bruto=String(fd.get('login')||'').trim().toLowerCase(),email=paraEmail(bruto);
   if(!(bruto.includes('@')?/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email):usuarioValido(bruto)))throw Error('Login: use um e-mail ou um usuário de 3 a 31 letras sem acento, números, ponto ou hífen.');
   const j=await funcao({acao:'nova_conta',email,nome:String(fd.get('nome')||'').trim(),...dados});
   contas=null;
   if(j.senha)modal={tipo:'senha',email:j.email,senha:j.senha,empresa:dados.empresa};
   else{modal=null;C.toast('Esse login já tinha conta: a licença foi ligada e ele entra com a senha dele.')}
  }else{
   const r=await C.db.from('jadem_licencas').update({...dados,ativo:fd.get('ativo')==='on',updated_at:new Date().toISOString()}).eq('owner_id',modal.id);
   if(r.error)throw r.error;
   modal=null;contas=null;C.toast('Conta salva. O cliente vê a mudança quando atualizar a página.');
  }
  C.render();
 }catch(err){C.toast(err.message||'Não foi possível salvar.');btn.disabled=false}
}
