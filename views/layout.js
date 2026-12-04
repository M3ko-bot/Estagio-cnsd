const { esc } = require('./helpers');

const CSS = `
:root{
  --bg:#e7e7e7;
  --panel:#ccd6e1;
  --tile:#c2cedb;
  --tile-hover:#d6e0ea;
  --line:#101010;
  --field:#ffffff;
  --muted:#4b5865;
  --radius:3px;
  --panel-radius:20px;
}
*{box-sizing:border-box}
html{min-height:100%}
body{
  margin:0;
  min-height:100vh;
  padding:28px clamp(14px,4vw,52px) 52px;
  background:var(--bg);
  color:var(--line);
  font-family:"Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif;
  font-size:16px;
  line-height:1.35;
}
a{color:inherit}
.page{max-width:1240px;margin:0 auto}
.toolbar{display:flex;align-items:stretch;gap:14px;margin-bottom:24px}
.btn{
  display:inline-flex;align-items:center;justify-content:center;
  min-height:62px;padding:10px 20px;
  border:3px solid var(--line);border-radius:var(--radius);
  background:var(--panel);color:var(--line);
  font:inherit;font-weight:500;text-decoration:none;text-align:center;
  cursor:pointer;transition:background .12s ease,transform .06s ease;
}
.btn:hover{background:var(--tile-hover)}
.btn:active{transform:translateY(1px)}
.btn--wide{min-width:252px}
.btn--submit{min-width:132px}
.toolbar-title{
  flex:1;display:flex;align-items:center;justify-content:center;
  min-height:62px;min-width:0;padding:10px 20px;
  border:3px solid var(--line);border-radius:var(--radius);
  background:var(--panel);font-size:1.05rem;font-weight:500;text-align:center;
}
.btn:focus-visible,input:focus-visible,textarea:focus-visible,summary:focus-visible,a:focus-visible{
  outline:3px solid #3b6f9e;outline-offset:2px;
}
.search{
  display:flex;flex:1;align-items:center;gap:12px;min-width:0;
  padding:9px 10px 9px 18px;
  border:3px solid var(--line);border-radius:var(--radius);
  background:var(--panel);
}
.search label{white-space:nowrap}
.search input{
  flex:1;min-width:0;height:40px;padding:0 12px;
  border:2px solid var(--line);border-radius:2px;
  background:var(--field);font:inherit;
}
.search .clear{white-space:nowrap;font-size:.85rem;text-decoration:underline}
.search .btn-search{
  width:44px;min-width:44px;height:44px;min-height:44px;padding:0;
  border-width:2px;font-size:1.15rem;line-height:1;
}
.panel{
  padding:26px;
  border:3px solid var(--line);
  border-radius:var(--panel-radius);
  background:var(--panel);
}
.alert{
  margin:0 0 20px;padding:12px 16px;
  border:3px solid var(--line);border-radius:var(--radius);
  background:#f4f1d6;font-weight:500;
}
.panel-head{
  display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;
  gap:8px 20px;margin:0 4px 18px;
}
.panel-context{margin:0;font-size:.95rem;color:var(--muted)}
.panel-context strong{color:var(--line)}
.panel-back{font-size:.9rem;text-decoration:underline;white-space:nowrap}

/* ---------- listas ---------- */
.list{
  display:flex;flex-direction:column;gap:14px;
  max-height:63vh;overflow-y:auto;
  padding:2px 16px 2px 2px;
  scrollbar-width:thin;scrollbar-color:#f7f7f7 transparent;
}
.list::-webkit-scrollbar{width:16px}
.list::-webkit-scrollbar-track{background:transparent}
.list::-webkit-scrollbar-thumb{background:#f7f7f7;border:2px solid #a9a9a9;border-radius:1px}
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
  background:var(--tile);
}
.cell.id{font-weight:600}
.cell.name{justify-content:flex-start;overflow-wrap:anywhere}
.cell.name a{text-decoration:none}
.cell.name a:hover{text-decoration:underline}
.cell.action{
  padding:8px 10px;text-align:center;text-decoration:none;
  transition:background .12s ease;
}
.cell.action:hover{background:var(--tile-hover)}
.cell.action.danger:hover{background:#e8c9c9}
.cell.media{position:relative;padding:0;overflow:hidden}
.cell.media .thumb{display:flex;width:100%;height:100%;align-items:center;justify-content:center}
.cell.media img{display:block;width:100%;height:64px;object-fit:cover;background:#fff}
.cell.media .badge{
  position:absolute;right:4px;bottom:4px;padding:0 6px;
  border:2px solid var(--line);border-radius:10px;
  background:#fff;font-size:.72rem;line-height:1.5;
}
.cell.media .empty{color:var(--muted)}
.cell.expandable{position:relative;display:block;padding:0}
.cell.expandable summary{
  position:relative;display:block;min-height:64px;padding:12px 30px 12px 14px;
  list-style:none;cursor:pointer;
}
.cell.expandable summary::-webkit-details-marker{display:none}
.cell.expandable summary::after{
  content:"+";position:absolute;right:10px;bottom:8px;
  font-size:1.05rem;font-weight:700;
}
.cell.expandable[open] summary::after{content:"\\2212"}
.cell.expandable .clamp{
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;
  overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;
}
.cell.expandable[open] .clamp{display:none}
.cell.expandable[open] summary{min-height:0;padding-bottom:4px}
.cell.expandable .full{
  padding:10px 14px 14px;border-top:2px solid rgba(16,16,16,.35);
  white-space:pre-wrap;overflow-wrap:anywhere;
}
.empty-state{
  padding:42px 20px;text-align:center;
  border:3px dashed rgba(16,16,16,.35);border-radius:var(--radius);
  color:var(--muted);
}

/* ---------- formulários ---------- */
.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:26px 28px}
.form-grid .full{grid-column:1/-1}
.field{display:flex;flex-direction:column;gap:8px;min-width:0}
.field > label,.field-label{font-weight:600}
.field input,.field textarea{
  width:100%;padding:12px 14px;
  border:2px solid var(--line);border-radius:2px;
  background:var(--field);color:var(--line);font:inherit;
}
.field textarea{min-height:210px;resize:vertical;line-height:1.45}
.field input[type="date"]{min-height:48px}
.file-pick{
  display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;
  padding:12px 16px;border:2px solid var(--line);border-radius:var(--radius);
  background:var(--panel);cursor:pointer;user-select:none;
  transition:background .12s ease;
}
.file-pick:hover{background:var(--tile-hover)}
.file-pick:focus-within{outline:3px solid #3b6f9e;outline-offset:2px}
.file-pick input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
.file-pick .pick-label{font-weight:600}
.file-pick .pick-name{color:var(--muted);font-size:.9rem}
.gallery{display:flex;flex-wrap:wrap;gap:14px;margin:0;padding:0;list-style:none}
.gallery li{
  display:flex;flex-direction:column;align-items:center;gap:6px;
  padding:8px;border:2px solid var(--line);border-radius:var(--radius);
  background:var(--tile);
}
.gallery img{
  display:block;width:132px;height:100px;object-fit:cover;
  border:1px solid rgba(16,16,16,.35);background:#fff;
}
.gallery .remove{font-size:.85rem;text-decoration:underline}
.muted{color:var(--muted)}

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
  body{padding:16px 10px 36px}
  .device-row{grid-template-columns:repeat(3,minmax(0,1fr))}
  .device-row .cell.id,.device-row .cell.name{grid-column:1/-1}
  .maint-row{grid-template-columns:1fr 1fr}
  .maint-row .cell.media{grid-column:1/-1}
  .maint-row .cell.action{grid-column:auto}
  .list{padding-right:8px}
  .btn{min-height:54px}
}
`;

function layout(title, body, options = {}) {
  const script = options.script ? `<script>${options.script}</script>` : '';
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>${esc(title)}</title>
  <style>${CSS}</style>
</head>
<body>
${body}
${script}
</body>
</html>`;
}

module.exports = { layout, CSS };
