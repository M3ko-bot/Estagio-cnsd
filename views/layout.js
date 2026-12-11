const { esc } = require('./helpers');

const CSS = `
:root{
  /* Paleta CNSD (paleta-cnsd.html + tema escuro do site) */
  --navy:#0B2255;
  --navy2:#0B2A4A;
  --cyan:#00CCFF;
  --teal:#00CDE8;
  --cyan-accent:#00B5D9;
  --yellow:#FFEB00;
  --orange:#FBAE22;
  --orange-dark:#E09A1B;
  --dark-bg:#080B14;
  --dark-text:#EAEFF5;
  --dark-accent:#009ED8;

  /* Tema escuro (padrão) */
  --bg:var(--dark-bg);
  --text:var(--dark-text);
  --panel:var(--navy);
  --surface:var(--navy2);
  --neutral:#0F1E36;
  --muted:rgba(234,239,245,.68);
  --muted-2:rgba(234,239,245,.42);
  --accent:var(--orange);
  --line:var(--orange);
  --line-soft:rgba(251,174,34,.4);
  --primary:var(--orange);
  --primary-hover:var(--orange-dark);
  --primary-ink:var(--navy);
  --id-bg:var(--orange);
  --id-ink:var(--navy);
  --action-hover:var(--orange);
  --action-hover-ink:var(--navy);
  --danger-hover:var(--orange-dark);
  --danger-hover-ink:var(--navy);
  --alert-bg:var(--orange);
  --alert-ink:var(--navy);
  --badge-bg:var(--orange);
  --badge-ink:var(--navy);
  --media-bg:var(--navy2);
  --media-ink:var(--teal);
  --divider:rgba(251,174,34,.4);
  --empty-bg:rgba(255,255,255,.03);
  --empty-border:rgba(251,174,34,.5);
  --scroll-thumb:rgba(251,174,34,.75);
  --scroll-border:rgba(251,174,34,.5);
  --shadow:0 10px 30px rgba(0,0,0,.35);
  --radius:3px;
  --panel-radius:20px;
}

html[data-theme="light"]{
  --bg:#F6F9FC;
  --text:var(--navy);
  --panel:#EAF9FF;
  --surface:#FFFFFF;
  --neutral:#F3F4F5;
  --muted:rgba(11,34,85,.72);
  --muted-2:#B3B3B3;
  --accent:var(--cyan-accent);
  --line:var(--navy);
  --line-soft:rgba(11,34,85,.25);
  --primary:var(--navy);
  --primary-hover:var(--navy2);
  --primary-ink:#FFFFFF;
  --id-bg:var(--cyan);
  --id-ink:var(--navy);
  --action-hover:var(--navy2);
  --action-hover-ink:#FFFFFF;
  --danger-hover:var(--orange);
  --danger-hover-ink:var(--navy);
  --alert-bg:var(--orange);
  --alert-ink:var(--navy);
  --badge-bg:var(--yellow);
  --badge-ink:var(--navy);
  --media-bg:var(--teal);
  --media-ink:var(--navy);
  --divider:rgba(11,34,85,.25);
  --empty-bg:rgba(255,255,255,.55);
  --empty-border:rgba(11,34,85,.4);
  --scroll-thumb:#FFFFFF;
  --scroll-border:var(--navy);
  --shadow:0 10px 30px rgba(11,34,85,.12);
}

*{box-sizing:border-box}
html{min-height:100%}
body{
  margin:0;
  min-height:100vh;
  padding:28px clamp(14px,4vw,52px) 86px;
  background:var(--bg);
  color:var(--text);
  font-family:"Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif;
  font-size:16px;
  line-height:1.35;
  transition:background-color .2s ease,color .2s ease;
}
::selection{background:var(--accent);color:var(--navy)}
a{color:inherit}
.page{max-width:1240px;margin:0 auto}
.brandbar{display:flex;align-items:center;margin-bottom:18px}
.brand{
  display:inline-flex;align-items:center;gap:14px;
  text-decoration:none;min-width:0;
}
.brand-logo{
  display:block;width:88px;height:88px;padding:4px;
  background:#FFFFFF;border:3px solid var(--line);border-radius:10px;
  object-fit:contain;
}
.brand-wordmark{
  font-size:1.35rem;font-weight:700;letter-spacing:-.01em;
  color:var(--text);line-height:1.1;
}
.brand-wordmark small{
  display:block;margin-top:4px;
  font-size:.78rem;font-weight:500;letter-spacing:.02em;color:var(--muted);
}
.brand:hover .brand-wordmark{color:var(--accent)}
.toolbar{display:flex;align-items:stretch;gap:14px;margin-bottom:24px}
.btn{
  display:inline-flex;align-items:center;justify-content:center;
  min-height:62px;padding:10px 20px;
  border:3px solid var(--line);border-radius:var(--radius);
  background:var(--surface);color:var(--text);
  font:inherit;font-weight:600;text-decoration:none;text-align:center;
  cursor:pointer;transition:background .12s ease,color .12s ease,transform .06s ease;
}
.btn:hover{background:var(--neutral)}
.btn:active{transform:translateY(1px)}
.btn--primary{background:var(--primary);color:var(--primary-ink)}
.btn--primary:hover{background:var(--primary-hover);color:var(--primary-ink)}
.btn--wide{min-width:252px}
.btn--submit{min-width:132px}
.toolbar-title{
  flex:1;display:flex;align-items:center;justify-content:center;
  min-height:62px;min-width:0;padding:10px 20px;
  border:3px solid var(--line);border-radius:var(--radius);
  background:var(--surface);color:var(--text);
  font-size:1.05rem;font-weight:600;text-align:center;
}
.btn:focus-visible,input:focus-visible,textarea:focus-visible,summary:focus-visible,a:focus-visible{
  outline:3px solid var(--accent);outline-offset:2px;
}
.search{
  display:flex;flex:1;align-items:center;gap:12px;min-width:0;
  padding:9px 10px 9px 18px;
  border:3px solid var(--line);border-radius:var(--radius);
  background:var(--surface);
}
.search label{white-space:nowrap;font-weight:600}
.search input{
  flex:1;min-width:0;height:40px;padding:0 12px;
  border:2px solid var(--muted-2);border-radius:2px;
  background:var(--neutral);font:inherit;color:var(--text);
}
.search input::placeholder{color:var(--muted-2)}
.search input:focus{border-color:var(--accent)}
.search .clear{white-space:nowrap;font-size:.85rem;color:var(--accent);text-decoration:underline}
.search .btn-search{
  width:44px;min-width:44px;height:44px;min-height:44px;padding:0;
  border-width:2px;background:var(--surface);color:var(--accent);
  font-size:1.15rem;line-height:1;
}
.search .btn-search:hover{background:var(--accent);color:var(--navy)}
.panel{
  padding:26px;
  border:3px solid var(--line);
  border-radius:var(--panel-radius);
  background:var(--panel);
  box-shadow:var(--shadow);
  transition:background-color .2s ease,border-color .2s ease;
}
.alert{
  margin:0 0 20px;padding:12px 16px;
  border:3px solid var(--line);border-radius:var(--radius);
  background:var(--alert-bg);color:var(--alert-ink);font-weight:600;
}
.panel-head{
  display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;
  gap:8px 20px;margin:0 4px 18px;
}
.panel-context{margin:0;font-size:.95rem;color:var(--muted)}
.panel-context strong{color:var(--text)}
.panel-back{font-size:.9rem;color:var(--accent);text-decoration:underline;white-space:nowrap}
.panel-back:hover{color:var(--text)}

/* ---------- listas ---------- */
.list{
  display:flex;flex-direction:column;gap:14px;
  max-height:63vh;overflow-y:auto;
  padding:2px 16px 2px 2px;
  scrollbar-width:thin;scrollbar-color:var(--scroll-thumb) transparent;
}
.list::-webkit-scrollbar{width:16px}
.list::-webkit-scrollbar-track{background:transparent}
.list::-webkit-scrollbar-thumb{
  background:var(--scroll-thumb);
  border:2px solid var(--scroll-border);
  border-radius:1px;
}
.device-row{
  display:grid;grid-template-columns:84px minmax(0,1fr) 132px 96px 96px;
  gap:10px;align-items:stretch;
}
.maint-row{
  display:grid;
  grid-template-columns:78px minmax(140px,1.35fr) minmax(140px,1.35fr) 108px minmax(100px,.9fr) 104px 92px 92px;
  gap:10px;align-items:stretch;
}
.cell{
  display:flex;align-items:center;justify-content:center;
  min-width:0;min-height:64px;padding:12px 14px;
  border:3px solid var(--line);border-radius:var(--radius);
  background:var(--surface);color:var(--text);
  transition:background-color .15s ease,color .15s ease,border-color .15s ease;
}
.cell.id{background:var(--id-bg);color:var(--id-ink);font-weight:700}
.cell.name{justify-content:flex-start;overflow-wrap:anywhere}
.cell.name a{text-decoration:none}
.cell.name a:hover{color:var(--accent);text-decoration:underline}
.cell.neutral{background:var(--neutral)}
.cell.action{
  padding:8px 10px;text-align:center;text-decoration:none;font-weight:600;
  transition:background .12s ease,color .12s ease;
}
.cell.action:hover{background:var(--action-hover);color:var(--action-hover-ink)}
.cell.action.danger:hover{background:var(--danger-hover);color:var(--danger-hover-ink)}
.cell.media{
  position:relative;padding:0;overflow:hidden;
  background:var(--media-bg);color:var(--media-ink);
}
.cell.media .thumb{display:flex;width:100%;height:100%;align-items:center;justify-content:center}
.cell.media img{display:block;width:100%;height:64px;object-fit:cover;background:var(--surface)}
.cell.media .badge{
  position:absolute;right:4px;bottom:4px;padding:0 6px;
  border:2px solid var(--line);border-radius:10px;
  background:var(--badge-bg);color:var(--badge-ink);
  font-size:.72rem;font-weight:700;line-height:1.5;
}
.cell.media .empty{color:var(--media-ink)}
.cell.expandable{position:relative;display:block;padding:0}
.cell.expandable summary{
  position:relative;display:block;min-height:64px;padding:12px 30px 12px 14px;
  list-style:none;cursor:pointer;
}
.cell.expandable summary::-webkit-details-marker{display:none}
.cell.expandable summary::after{
  content:"+";position:absolute;right:10px;bottom:8px;
  font-size:1.05rem;font-weight:700;color:var(--accent);
}
.cell.expandable[open] summary::after{content:"\\2212"}
.cell.expandable .clamp{
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;
  overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;
}
.cell.expandable[open] .clamp{display:none}
.cell.expandable[open] summary{min-height:0;padding-bottom:4px}
.cell.expandable .full{
  padding:10px 14px 14px;border-top:2px solid var(--divider);
  white-space:pre-wrap;overflow-wrap:anywhere;
}
.empty-state{
  padding:42px 20px;text-align:center;
  border:3px dashed var(--empty-border);border-radius:var(--radius);
  color:var(--text);background:var(--empty-bg);
  font-weight:600;
}

/* ---------- formulários ---------- */
.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:26px 28px}
.form-grid .full{grid-column:1/-1}
.field{display:flex;flex-direction:column;gap:8px;min-width:0}
.field > label,.field-label{font-weight:600}
.field input,.field textarea{
  width:100%;padding:12px 14px;
  border:2px solid var(--line);border-radius:2px;
  background:var(--surface);color:var(--text);font:inherit;
}
.field input::placeholder,.field textarea::placeholder{color:var(--muted-2)}
.field textarea{min-height:210px;resize:vertical;line-height:1.45}
.field input[type="date"]{min-height:48px}
.file-pick{
  display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;
  padding:12px 16px;border:2px solid var(--line);border-radius:var(--radius);
  background:var(--surface);color:var(--text);cursor:pointer;user-select:none;
  transition:background .12s ease;
}
.file-pick:hover{background:var(--neutral)}
.file-pick:focus-within{outline:3px solid var(--accent);outline-offset:2px}
.file-pick input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
.file-pick .pick-label{font-weight:600}
.file-pick .pick-name{color:var(--muted);font-size:.9rem}
.gallery{display:flex;flex-wrap:wrap;gap:14px;margin:0;padding:0;list-style:none}
.gallery li{
  display:flex;flex-direction:column;align-items:center;gap:6px;
  padding:8px;border:2px solid var(--line);border-radius:var(--radius);
  background:var(--media-bg);color:var(--media-ink);
}
.gallery img{
  display:block;width:132px;height:100px;object-fit:cover;
  border:2px solid var(--line);background:var(--surface);
}
.gallery .remove{font-size:.85rem;font-weight:600;text-decoration:underline}
.gallery .remove:hover{color:var(--text)}
.muted{color:var(--muted)}

/* ---------- alternador de tema ---------- */
.theme-toggle{
  position:fixed;right:clamp(12px,3vw,28px);bottom:clamp(12px,3vw,28px);z-index:100;
  display:inline-flex;align-items:center;gap:9px;
  padding:10px 16px;
  border:2px solid var(--line);border-radius:999px;
  background:var(--surface);color:var(--text);
  font:inherit;font-size:.9rem;font-weight:600;
  cursor:pointer;box-shadow:var(--shadow);
  transition:background .15s ease,color .15s ease,border-color .15s ease;
}
.theme-toggle:hover{background:var(--neutral)}
.theme-toggle:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.theme-toggle .theme-icon{
  display:inline-flex;align-items:center;justify-content:center;
  font-size:1.05rem;line-height:1;color:var(--orange);
}

@media (max-width:900px){
  .toolbar{flex-wrap:wrap}
  .toolbar-title{order:-1;flex-basis:100%}
  .btn--wide{min-width:0;flex:1}
  .search{flex-basis:100%}
  .device-row{grid-template-columns:72px minmax(0,1fr) 96px 96px 96px}
  .maint-row{grid-template-columns:repeat(4,minmax(0,1fr))}
  .maint-row .cell.id,.maint-row .cell.expandable{grid-column:1/-1}
  .maint-row .cell.action{grid-column:span 2}
  .form-grid{grid-template-columns:1fr}
  .panel{padding:18px}
}
@media (max-width:560px){
  body{padding:16px 10px 78px}
  .device-row{grid-template-columns:repeat(3,minmax(0,1fr))}
  .device-row .cell.id,.device-row .cell.name{grid-column:1/-1}
  .maint-row{grid-template-columns:1fr 1fr}
  .maint-row .cell.media{grid-column:1/-1}
  .maint-row .cell.action{grid-column:auto}
  .list{padding-right:8px}
  .btn{min-height:54px}
  .theme-toggle{right:10px;bottom:10px;padding:9px 13px}
  .brand-logo{width:70px;height:70px}
  .brand-wordmark{font-size:1.15rem}
}
`;

// Aplica o tema salvo antes da página pintar (evita "flash" do tema escuro).
const THEME_BOOT = `
try {
  if (localStorage.getItem('cnsd-theme') === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
  }
} catch (e) {}`;

const THEME_SCRIPT = `
(function () {
  var root = document.documentElement;
  var botao = document.getElementById('theme-toggle');
  if (!botao) return;
  var icone = botao.querySelector('.theme-icon');
  var rotulo = botao.querySelector('.theme-label');

  function aplicar(tema) {
    var escuro = tema !== 'light';
    root.setAttribute('data-theme', escuro ? 'dark' : 'light');
    icone.textContent = escuro ? '\\u2600' : '\\u263E';
    rotulo.textContent = escuro ? 'Modo claro' : 'Modo escuro';
    botao.setAttribute('aria-pressed', String(escuro));
    botao.setAttribute('aria-label', escuro ? 'Ativar modo claro' : 'Ativar modo escuro');
  }

  aplicar(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');

  botao.addEventListener('click', function () {
    var tema = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    aplicar(tema);
    try { localStorage.setItem('cnsd-theme', tema); } catch (e) {}
  });

  window.addEventListener('storage', function (e) {
    if (e.key === 'cnsd-theme') aplicar(e.newValue === 'light' ? 'light' : 'dark');
  });
})();`;

function brandBar() {
  return `
  <header class="brandbar">
    <a class="brand" href="/" aria-label="CNSD Manutenções — início">
      <img class="brand-logo" src="/logo" alt="CNSD — Colégio Nossa Senhora das Dores">
      <span class="brand-wordmark">
        Manutenções
        <small>Controle de dispositivos</small>
      </span>
    </a>
  </header>`;
}

function layout(title, body, options = {}) {
  const script = options.script ? `<script>${options.script}</script>` : '';
  return `<!DOCTYPE html>
<html lang="pt-BR" data-theme="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark light">
  <title>${esc(title)}</title>
  <script>${THEME_BOOT}</script>
  <style>${CSS}</style>
</head>
<body>
${body}
<button class="theme-toggle" id="theme-toggle" type="button" aria-pressed="true" aria-label="Ativar modo claro">
  <span class="theme-icon" aria-hidden="true">&#9728;</span>
  <span class="theme-label">Modo claro</span>
</button>
<script>${THEME_SCRIPT}</script>
${script}
</body>
</html>`;
}

module.exports = { layout, brandBar, CSS };
