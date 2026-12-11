let nistFilterLayer = "Todas";
let nistSearchQuery = "";
let bitacoraSearchQuery = "";

document.addEventListener("DOMContentLoaded", async () => {
  initTheme();
  await ProjectStore.init();
  bindGlobalEvents();
  renderAll();
});

function initTheme() {
  const saved = localStorage.getItem("ti3062_21_theme") || "light";
  applyTheme(saved);
}

function applyTheme(mode) {
  document.documentElement.setAttribute("data-theme", mode);
  localStorage.setItem("ti3062_21_theme", mode);
  const lbl = document.getElementById("theme-label");
  if (lbl) lbl.textContent = mode === "dark" ? "Claro" : "Oscuro";
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.add("hidden"), 3200);
}

function esc(str) {
  return PDFGenerator.esc(str);
}

window.openLightbox = (idx) => {
  const item = ProjectStore.state.bitacora[idx];
  if (!item) return;
  const src = item.imagenData || item.imagenRuta;
  if (!src) return;
  document.getElementById("lightbox-img").src = src;
  document.getElementById("lightbox-caption").textContent = `${item.id} · ${item.titulo} (${item.referencia})`;
  document.getElementById("lightbox").classList.remove("hidden");
};

function closeLightbox() {
  document.getElementById("lightbox").classList.add("hidden");
}

function bindGlobalEvents() {
  document.getElementById("btn-theme").addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    applyTheme(cur === "dark" ? "light" : "dark");
  });

  document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
  document.getElementById("lightbox").addEventListener("click", (e) => {
    if (e.target.id === "lightbox") closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });

  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("view-" + btn.dataset.tab).classList.add("active");
      if (btn.dataset.tab === "documento") renderDocumento();
    });
  });

  document.getElementById("btn-exportar").addEventListener("click", () => {
    ProjectStore.exportJSON();
    showToast("Archivo proyecto-21.json exportado.");
  });

  document.getElementById("btn-importar").addEventListener("click", () => {
    document.getElementById("input-importar-json").click();
  });

  document.getElementById("input-importar-json").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      await ProjectStore.importJSON(file);
      renderAll();
      showToast("Proyecto restaurado completamente desde JSON.");
    } catch (err) {
      alert("Error al importar JSON: " + err.message);
    }
    e.target.value = "";
  });

  document.getElementById("btn-recargar-repo").addEventListener("click", async () => {
    await ProjectStore.loadFromRepo();
    renderAll();
    showToast("Datos sincronizados desde /data/proyecto-21.json.");
  });

  document.getElementById("btn-generar-pdf").addEventListener("click", () => {
    PDFGenerator.openPrintWindow(ProjectStore.state);
  });
}

function renderAll() {
  const s = ProjectStore.state;
  document.getElementById("header-subtitle").textContent =
    `${s.meta.estudiante} · ${s.problematica.organizacion} · ${s.meta.urlSistema}`;
  renderResumen();
  renderPlanificacion();
  renderProblematica();
  renderCloud();
  renderNist();
  renderBitacora();
  renderValidacion();
  renderDocumento();
}

function renderResumen() {
  const s = ProjectStore.state;
  const m = PDFGenerator.computeMetrics(s);
  const enProgreso = s.tareas.filter(t => t.estado === "En progreso").length;
  const pendientes = s.tareas.filter(t => t.estado === "Pendiente").length;
  const fallidas = s.pruebas.filter(p => p.estado !== "Aprobada").length;

  const radius = 48;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (m.avance / 100) * circ;

  const roles = ["Administración", "Desarrollo", "Auditoría"];
  const barrasRoles = roles.map(r => {
    const list = s.tareas.filter(t => t.rol === r);
    const ok = list.filter(t => t.estado === "Completada").length;
    const pct = list.length ? Math.round((ok / list.length) * 100) : 0;
    return `
      <div class="bar-row">
        <div class="bar-meta"><span>${r}</span><span>${ok}/${list.length} tareas (${pct}%)</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      </div>`;
  }).join("");

  const capas = ["Identidad", "Red", "Aplicación", "Proveedor"];
  const maxCapa = Math.max(1, ...capas.map(c => s.controlesNist.filter(n => n.capa === c).length));
  const barrasCapas = capas.map(c => {
    const count = s.controlesNist.filter(n => n.capa === c).length;
    const pct = Math.round((count / maxCapa) * 100);
    return `
      <div class="bar-row">
        <div class="bar-meta"><span>Capa ${c}</span><span>${count} control(es)</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      </div>`;
  }).join("");

  document.getElementById("view-resumen").innerHTML = `
    <div class="kpi-grid">
      <div class="kpi">
        <div><div class="label">Avance Global</div><div class="val">${m.avance}%</div><div class="sub">${m.completadas} de ${m.totalTareas} tareas</div></div>
        <div class="kpi-ico"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="20 6 9 17 4 12"/></svg></div>
      </div>
      <div class="kpi">
        <div><div class="label">Estado de Tareas</div><div class="val">${m.completadas} / ${enProgreso} / ${pendientes}</div><div class="sub">Listas / En curso / Pend.</div></div>
        <div class="kpi-ico"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/></svg></div>
      </div>
      <div class="kpi">
        <div><div class="label">Controles NIST</div><div class="val">${s.controlesNist.length}</div><div class="sub">SP 800-53 Rev. 5</div></div>
        <div class="kpi-ico"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
      </div>
      <div class="kpi">
        <div><div class="label">Pruebas Validadas</div><div class="val">${m.pruebasOk} / ${m.totalPruebas}</div><div class="sub">${fallidas} fallida(s) registrada(s)</div></div>
        <div class="kpi-ico"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg></div>
      </div>
      <div class="kpi">
        <div><div class="label">Riesgos Residuales</div><div class="val">${s.riesgosResiduales.length}</div><div class="sub">${s.accionesMejora.length} mejoras · ${s.bitacora.length} evidencias</div></div>
        <div class="kpi-ico"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-head"><h2>Progreso y Distribución por Rol</h2><span class="pill pill-ok">${m.avance}% Completado</span></div>
        <div class="donut-wrap" style="margin-bottom:18px">
          <svg class="donut-svg" viewBox="0 0 120 120">
            <circle class="donut-bg" cx="60" cy="60" r="${radius}"></circle>
            <circle class="donut-fg" cx="60" cy="60" r="${radius}" stroke-dasharray="${circ}" stroke-dashoffset="${offset}"></circle>
          </svg>
          <div style="flex:1;min-width:180px">
            <div style="font-size:13px;color:var(--muted);margin-bottom:6px">Cumplimiento de hitos (${s.hitos.length} hitos)</div>
            ${barrasRoles}
          </div>
        </div>
        <h3>Cobertura de Controles NIST por Capa</h3>
        ${barrasCapas}
      </div>

      <div class="card">
        <div class="card-head"><h2>Arquitectura Desplegada en AWS Academy</h2><span class="pill pill-info">us-east-1a</span></div>
        <div class="table-wrap">
          <table>
            <tbody>
              <tr><th>VPC y Red</th><td><code>VPC-21</code> (<code>10.21.0.0/16</code>) con <code>IGW-21</code></td></tr>
              <tr><th>Subred Pública</th><td><code>subnet-publica-21</code> (<code>10.21.1.0/24</code>) → <code>web-21</code> (<code>10.21.1.137</code>)</td></tr>
              <tr><th>Subred Privada</th><td><code>subnet-privada-21</code> (<code>10.21.2.0/24</code>) → <code>bd-21</code> (<code>10.21.2.187</code>, sin IP pública ni Internet)</td></tr>
              <tr><th>Security Groups</th><td><code>sg-web-21</code> (80/443 + SSH Mi IP) → <code>sg-bd-21</code> (3306 y 22 solo desde <code>sg-web-21</code>)</td></tr>
              <tr><th>Endurecimiento SO</th><td>3 roles, usuarios <code>*21</code>, <code>sudoers.d</code>, ED25519 + TOTP, UFW, LUKS <code>/respaldos</code> y <code>auditd</code></td></tr>
              <tr><th>Aplicación Caso</th><td><strong>${esc(s.problematica.organizacion)}</strong> (PHP/PDO + CSRF + MariaDB <code>ti3062_21</code> + respaldo <code>cron</code>)</td></tr>
              <tr><th>Repositorio GitHub</th><td><a href="${esc(s.meta.urlRepositorio)}" target="_blank" rel="noopener" style="color:var(--brand);font-weight:600">${esc(s.meta.urlRepositorio)}</a></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
}

function renderPlanificacion() {
  const s = ProjectStore.state;
  document.getElementById("view-planificacion").innerHTML = `
    <div class="card">
      <div class="card-head"><h2>Metadatos del Proyecto (Edición en Vivo para Defensa)</h2><span class="pill pill-info">Reflejo inmediato en PDF</span></div>
      <div class="form-grid">
        <div><label>Estudiante</label><input id="meta-estudiante" value="${esc(s.meta.estudiante)}"></div>
        <div><label>Número de Lista</label><input id="meta-lista" value="${esc(s.meta.numeroLista)}"></div>
        <div><label>Docente</label><input id="meta-docente" value="${esc(s.meta.docente)}"></div>
        <div><label>URL Sistema Web</label><input id="meta-url-sys" value="${esc(s.meta.urlSistema)}"></div>
        <div><label>URL Repositorio GitHub</label><input id="meta-url-repo" value="${esc(s.meta.urlRepositorio)}"></div>
      </div>
      <button type="button" class="btn btn-brand btn-sm" id="btn-save-meta">Guardar Metadatos</button>
    </div>

    <div class="card">
      <div class="card-head"><h2>Hitos del Proyecto</h2><span class="pill pill-ok">${s.hitos.length} Hitos</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Nombre del Hito</th><th>Fecha Objetivo</th><th>Estado</th></tr></thead>
          <tbody>
            ${s.hitos.map(h => `<tr><td><strong>${esc(h.id)}</strong></td><td>${esc(h.nombre)}</td><td>${esc(h.fecha)}</td><td><span class="pill pill-ok">${esc(h.estado)}</span></td></tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h2>Gestión de Tareas por Rol</h2><span class="pill pill-info">${s.tareas.length} Tareas</span></div>
      <form id="form-tarea" class="form-grid">
        <div><label>ID</label><input name="id" placeholder="T-17" required></div>
        <div><label>Hito</label><input name="hito" placeholder="H4" required></div>
        <div><label>Descripción Tarea</label><input name="nombre" placeholder="Detalle de actividad" required></div>
        <div><label>Rol</label><select name="rol"><option>Administración</option><option>Desarrollo</option><option>Auditoría</option></select></div>
        <div><label>Inicio</label><input type="date" name="inicio" required></div>
        <div><label>Término</label><input type="date" name="fin" required></div>
        <div><label>Dependencia</label><input name="dependencia" value="T-16"></div>
        <div><label>Estado</label><select name="estado"><option>Completada</option><option>En progreso</option><option>Pendiente</option></select></div>
        <div style="align-self:end"><button type="submit" class="btn btn-primary btn-sm">Agregar Tarea</button></div>
      </form>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Hito</th><th>Tarea</th><th>Rol</th><th>Inicio</th><th>Término</th><th>Dep.</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>
            ${s.tareas.map((t, i) => `<tr>
              <td><strong>${esc(t.id)}</strong></td><td>${esc(t.hito)}</td><td>${esc(t.nombre)}</td>
              <td><span class="pill pill-info">${esc(t.rol)}</span></td>
              <td>${esc(t.inicio)}</td><td>${esc(t.fin)}</td><td>${esc(t.dependencia)}</td>
              <td><span class="pill ${t.estado === "Completada" ? "pill-ok" : t.estado === "En progreso" ? "pill-warn" : "pill-err"}">${esc(t.estado)}</span></td>
              <td style="white-space:nowrap">
                <button class="btn btn-secondary btn-sm" onclick="toggleTarea(${i})">Estado</button>
                <button class="btn btn-danger btn-sm" onclick="deleteTarea(${i})">✕</button>
              </td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>`;

  document.getElementById("btn-save-meta").onclick = () => {
    s.meta.estudiante = document.getElementById("meta-estudiante").value.trim();
    s.meta.numeroLista = document.getElementById("meta-lista").value.trim();
    s.meta.docente = document.getElementById("meta-docente").value.trim();
    s.meta.urlSistema = document.getElementById("meta-url-sys").value.trim();
    s.meta.urlRepositorio = document.getElementById("meta-url-repo").value.trim();
    ProjectStore.save();
    renderAll();
    showToast("Metadatos actualizados (listo para regenerar PDF).");
  };

  document.getElementById("form-tarea").onsubmit = (e) => {
    e.preventDefault();
    s.tareas.push(Object.fromEntries(new FormData(e.target).entries()));
    ProjectStore.save();
    renderAll();
    showToast("Nueva tarea agregada.");
  };
}

window.toggleTarea = (idx) => {
  const estados = ["Pendiente", "En progreso", "Completada"];
  const cur = ProjectStore.state.tareas[idx].estado;
  ProjectStore.state.tareas[idx].estado = estados[(estados.indexOf(cur) + 1) % estados.length];
  ProjectStore.save();
  renderAll();
  showToast(`Tarea ${ProjectStore.state.tareas[idx].id} → ${ProjectStore.state.tareas[idx].estado}`);
};

window.deleteTarea = (idx) => {
  if (!confirm("¿Eliminar esta tarea del cronograma?")) return;
  ProjectStore.state.tareas.splice(idx, 1);
  ProjectStore.save();
  renderAll();
  showToast("Tarea eliminada.");
};

function renderProblematica() {
  const s = ProjectStore.state;
  document.getElementById("view-problematica").innerHTML = `
    <div class="card">
      <div class="card-head"><h2>Problemática del Caso: ${esc(s.problematica.organizacion)}</h2><span class="pill pill-info">Ley 19.628 / Ley 21.719</span></div>
      <label for="edit-contexto">Contexto Operativo y Riesgo (Editable en vivo)</label>
      <textarea id="edit-contexto" rows="3" style="margin-bottom:10px">${esc(s.problematica.contexto)}</textarea>
      <button type="button" class="btn btn-brand btn-sm" id="btn-save-contexto">Guardar Contexto</button>
      <div class="grid-2" style="margin-top:16px">
        <div><h3>Actores Involucrados</h3><ul>${(s.problematica.actores || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div><h3>Procesos Afectados</h3><ul>${(s.problematica.procesosAfectados || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div><h3>Necesidades Críticas</h3><ul>${(s.problematica.necesidadesCriticas || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div><h3>Características Clave Ligadas al Diseño</h3><ul>${(s.problematica.caracteristicasClave || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div><h3>Dependencias Técnicas</h3><ul>${(s.problematica.dependencias || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div><h3>Limitaciones y Compensación</h3><ul>${(s.problematica.limitaciones || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h2>Requerimientos Funcionales (RF) y No Funcionales (RNF)</h2><span class="pill pill-ok">${s.requerimientos.length} Requerimientos</span></div>
      <form id="form-req" class="form-grid">
        <div><label>ID</label><input name="id" placeholder="RNF-07" required></div>
        <div><label>Tipo</label><select name="tipo"><option>RF</option><option>RNF</option></select></div>
        <div><label>Categoría</label><input name="categoria" placeholder="Seguridad / Disponibilidad" required></div>
        <div><label>Descripción</label><input name="descripcion" placeholder="Detalle técnico" required></div>
        <div><label>Control NIST</label><input name="control" placeholder="SC-28" required></div>
        <div style="align-self:end"><button type="submit" class="btn btn-primary btn-sm">Agregar Req.</button></div>
      </form>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Tipo</th><th>Categoría</th><th>Descripción</th><th>Control</th><th></th></tr></thead>
          <tbody>${s.requerimientos.map((r, i) => `<tr>
            <td><strong>${esc(r.id)}</strong></td>
            <td><span class="pill ${r.tipo === "RF" ? "pill-info" : "pill-warn"}">${esc(r.tipo)}</span></td>
            <td>${esc(r.categoria)}</td><td>${esc(r.descripcion)}</td>
            <td><code>${esc(r.control)}</code></td>
            <td><button class="btn btn-danger btn-sm" onclick="deleteReq(${i})">✕</button></td>
          </tr>`).join("")}</tbody>
        </table>
      </div>
    </div>`;

  document.getElementById("btn-save-contexto").onclick = () => {
    s.problematica.contexto = document.getElementById("edit-contexto").value.trim();
    ProjectStore.save();
    renderDocumento();
    showToast("Contexto actualizado.");
  };

  document.getElementById("form-req").onsubmit = (e) => {
    e.preventDefault();
    s.requerimientos.push(Object.fromEntries(new FormData(e.target).entries()));
    ProjectStore.save();
    renderAll();
    showToast("Requerimiento registrado.");
  };
}

window.deleteReq = (idx) => {
  if (!confirm("¿Eliminar este requerimiento?")) return;
  ProjectStore.state.requerimientos.splice(idx, 1);
  ProjectStore.save();
  renderAll();
};

function renderCloud() {
  const s = ProjectStore.state;
  document.getElementById("view-cloud").innerHTML = `
    <div class="card">
      <div class="card-head"><h2>Análisis Comparativo Cloud y Multicloud</h2><span class="pill pill-info">${s.alternativasCloud.length} Proveedores Evaluados</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Proveedor</th><th>Servicio Equivalente</th><th>Seguridad</th><th>Disponibilidad</th><th>Costo Mensual (Fuente)</th><th>Beneficios</th><th>Limitaciones y Riesgos</th></tr></thead>
          <tbody>${s.alternativasCloud.map((a, idx) => `<tr class="${idx === 0 ? "winner-row" : ""}">
            <td><strong>${esc(a.proveedor)}</strong>${idx === 0 ? '<br><span class="pill pill-ok" style="margin-top:4px">Seleccionado</span>' : ""}</td>
            <td>${esc(a.servicio)}</td><td>${esc(a.seguridad)}</td><td>${esc(a.disponibilidad)}</td>
            <td><strong>${esc(a.costo)}</strong></td><td>${esc(a.beneficios)}</td><td>${esc(a.limitaciones)}</td>
          </tr>`).join("")}</tbody>
        </table>
      </div>
    </div>
    <div class="grid-2">
      <div class="card">
        <div class="card-head"><h2>Selección Justificada</h2><span class="pill pill-ok">${esc(s.seleccionCloud.proveedor)}</span></div>
        <p>${esc(s.seleccionCloud.justificacion)}</p>
      </div>
      <div class="card">
        <div class="card-head"><h2>Alineación e Impacto en Gobierno TI</h2><span class="pill pill-info">COBIT 2019 · NIST</span></div>
        <p>${esc(s.seleccionCloud.impactoGobTI)}</p>
      </div>
    </div>`;
}

function renderNist() {
  const s = ProjectStore.state;
  const capas = ["Todas", "Identidad", "Red", "Aplicación", "Proveedor"];
  const filtered = s.controlesNist
    .map((n, origIdx) => ({ ...n, origIdx }))
    .filter(n => {
      const okCapa = nistFilterLayer === "Todas" || n.capa === nistFilterLayer;
      const q = nistSearchQuery.toLowerCase();
      const okText = !q || `${n.codigo} ${n.nombre} ${n.punto} ${n.riesgo} ${n.requerimiento}`.toLowerCase().includes(q);
      return okCapa && okText;
    });

  document.getElementById("view-nist").innerHTML = `
    <div class="card">
      <div class="card-head"><h2>Componentes con Control de Acceso</h2><span class="pill pill-info">${s.componentesAcceso.length} Componentes</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Componente</th><th>Rol Protector</th><th>Mecanismo Implementado</th></tr></thead>
          <tbody>${s.componentesAcceso.map(c => `<tr><td><strong>${esc(c.componente)}</strong></td><td><span class="pill pill-ok">${esc(c.rol)}</span></td><td>${esc(c.mecanismo)}</td></tr>`).join("")}</tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h2>Matriz de Controles NIST SP 800-53 Rev. 5</h2><span class="pill pill-ok">${filtered.length} / ${s.controlesNist.length} visibles</span></div>
      <form id="form-nist" class="form-grid">
        <div><label>Código</label><input name="codigo" placeholder="AU-6" required></div>
        <div><label>Nombre</label><input name="nombre" placeholder="Revisión de Auditoría" required></div>
        <div><label>Capa</label><select name="capa"><option>Identidad</option><option>Red</option><option>Aplicación</option><option>Proveedor</option></select></div>
        <div><label>Punto Aplicación</label><input name="punto" placeholder="web-21 / bd-21" required></div>
        <div><label>Riesgo Mitigado</label><input name="riesgo" placeholder="Riesgo" required></div>
        <div><label>Req.</label><input name="requerimiento" placeholder="RNF-04" required></div>
        <div><label>Impacto</label><input name="impacto" placeholder="Impacto técnico" required></div>
        <div style="align-self:end"><button type="submit" class="btn btn-primary btn-sm">Agregar Control</button></div>
      </form>

      <div class="filter-bar">
        <input type="text" id="nist-search" class="search-input" value="${esc(nistSearchQuery)}" placeholder="Buscar por código (SC-7, IA-2), riesgo o punto...">
        <div class="chips">
          ${capas.map(c => `<button type="button" class="chip ${nistFilterLayer === c ? "active" : ""}" onclick="setNistLayer('${c}')">${c}</button>`).join("")}
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead><tr><th>Código</th><th>Nombre</th><th>Capa</th><th>Punto</th><th>Riesgo Mitigado</th><th>Req.</th><th>Impacto</th><th></th></tr></thead>
          <tbody>${filtered.map(n => `<tr>
            <td><strong>${esc(n.codigo)}</strong></td><td>${esc(n.nombre)}</td>
            <td><span class="pill pill-info">${esc(n.capa)}</span></td><td>${esc(n.punto)}</td>
            <td>${esc(n.riesgo)}</td><td><code>${esc(n.requerimiento)}</code></td><td>${esc(n.impacto)}</td>
            <td><button class="btn btn-danger btn-sm" onclick="deleteNist(${n.origIdx})">✕</button></td>
          </tr>`).join("")}</tbody>
        </table>
      </div>
    </div>`;

  const searchEl = document.getElementById("nist-search");
  searchEl.oninput = (e) => {
    nistSearchQuery = e.target.value;
    const pos = e.target.selectionStart;
    renderNist();
    const again = document.getElementById("nist-search");
    again.focus();
    again.setSelectionRange(pos, pos);
  };

  document.getElementById("form-nist").onsubmit = (e) => {
    e.preventDefault();
    s.controlesNist.push(Object.fromEntries(new FormData(e.target).entries()));
    ProjectStore.save();
    renderAll();
    showToast("Control NIST agregado.");
  };
}

window.setNistLayer = (layer) => {
  nistFilterLayer = layer;
  renderNist();
};

window.deleteNist = (idx) => {
  if (!confirm("¿Eliminar este control NIST?")) return;
  ProjectStore.state.controlesNist.splice(idx, 1);
  ProjectStore.save();
  renderAll();
};

function renderBitacora() {
  const s = ProjectStore.state;
  const q = bitacoraSearchQuery.toLowerCase();
  const items = s.bitacora
    .map((b, origIdx) => ({ ...b, origIdx }))
    .filter(b => !q || `${b.id} ${b.titulo} ${b.referencia} ${b.responsable} ${b.descripcion}`.toLowerCase().includes(q));

  document.getElementById("view-bitacora").innerHTML = `
    <div class="card">
      <div class="card-head"><h2>Registrar Nueva Evidencia en Bitácora</h2><span class="pill pill-info">Compresión automática WebP</span></div>
      <form id="form-bitacora" class="form-grid">
        <div><label>ID</label><input name="id" placeholder="EV-29" required></div>
        <div><label>Fecha</label><input type="date" name="fecha" required></div>
        <div><label>Ref. Tarea/Control</label><input name="referencia" placeholder="SC-7 / T-04" required></div>
        <div><label>Responsable</label><input name="responsable" value="admin21" required></div>
        <div><label>Título Evidencia</label><input name="titulo" placeholder="Título descriptivo" required></div>
        <div><label>Adjuntar Captura (PNG/JPG)</label><input type="file" id="ev-file" accept="image/*"></div>
        <div style="grid-column: 1 / -1"><label>Descripción Técnica</label><input name="descripcion" placeholder="Qué evidencia esta captura" required></div>
        <div style="grid-column: 1 / -1"><label>Comando o Configuración Aplicada</label><input name="comando" placeholder="Ej: sudo ufw status verbose"></div>
        <div><button type="submit" class="btn btn-primary btn-sm">Guardar Evidencia</button></div>
      </form>
    </div>

    <div class="card">
      <div class="card-head">
        <h2>Bitácora Cronológica de Implementación (${items.length} / ${s.bitacora.length})</h2>
        <input type="text" id="bitacora-search" class="search-input" value="${esc(bitacoraSearchQuery)}" placeholder="Filtrar evidencias (EV-08, LUKS, P7, UFW)...">
      </div>
      <div class="ev-grid">
        ${items.map(b => {
          const imgSrc = b.imagenData || b.imagenRuta;
          return `
          <div class="evidencia-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
              <div>
                <span class="pill pill-info">${esc(b.id)} · ${esc(b.fecha)}</span>
                <span class="pill pill-ok" style="margin-left:4px">${esc(b.referencia)}</span>
              </div>
              <span class="pill pill-warn">${esc(b.responsable)}</span>
            </div>
            <strong style="font-size:14.5px;color:var(--text)">${esc(b.titulo)}</strong>
            <p style="margin:0;font-size:12.5px;color:var(--text-soft)">${esc(b.descripcion)}</p>
            ${b.comando ? `<code>${esc(b.comando)}</code>` : ""}
            ${imgSrc ? `
              <div class="ev-img-wrap" onclick="openLightbox(${b.origIdx})">
                <img class="evidencia-img" src="${esc(imgSrc)}" alt="${esc(b.titulo)}" loading="lazy" onerror="this.parentElement.style.display='none'">
                <span class="ev-zoom-tag">Ampliar 🔍</span>
              </div>` : ""}
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;padding-top:6px">
              <label class="btn btn-secondary btn-sm" style="margin:0;cursor:pointer">
                Cambiar Captura
                <input type="file" accept="image/*" hidden onchange="attachEvidenceImage(${b.origIdx}, this)">
              </label>
              <button type="button" class="btn btn-danger btn-sm" onclick="deleteEvidencia(${b.origIdx})">Eliminar</button>
            </div>
          </div>`;
        }).join("")}
      </div>
    </div>`;

  const searchEl = document.getElementById("bitacora-search");
  searchEl.oninput = (e) => {
    bitacoraSearchQuery = e.target.value;
    const pos = e.target.selectionStart;
    renderBitacora();
    const again = document.getElementById("bitacora-search");
    again.focus();
    again.setSelectionRange(pos, pos);
  };

  document.getElementById("form-bitacora").onsubmit = async (e) => {
    e.preventDefault();
    const item = Object.fromEntries(new FormData(e.target).entries());
    const file = document.getElementById("ev-file").files[0];
    if (file) item.imagenData = await ProjectStore.compressImage(file);
    s.bitacora.push(item);
    ProjectStore.save();
    renderAll();
    showToast("Evidencia registrada en bitácora.");
  };
}

window.attachEvidenceImage = async (idx, input) => {
  const file = input.files[0];
  if (!file) return;
  ProjectStore.state.bitacora[idx].imagenData = await ProjectStore.compressImage(file);
  ProjectStore.save();
  renderAll();
  showToast("Captura actualizada en " + ProjectStore.state.bitacora[idx].id);
};

window.deleteEvidencia = (idx) => {
  if (!confirm("¿Eliminar esta evidencia de la bitácora?")) return;
  ProjectStore.state.bitacora.splice(idx, 1);
  ProjectStore.save();
  renderAll();
};

function renderValidacion() {
  const s = ProjectStore.state;
  document.getElementById("view-validacion").innerHTML = `
    <div class="card">
      <div class="card-head"><h2>Pruebas de Validación de Seguridad (P1–P9)</h2><span class="pill pill-ok">Haz clic en Estado para simular cambios</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Objetivo</th><th>Comando</th><th>Esperado</th><th>Obtenido</th><th>NIST</th><th>Estado</th></tr></thead>
          <tbody>${s.pruebas.map((p, i) => `<tr>
            <td><strong>${esc(p.id)}</strong></td><td>${esc(p.objetivo)}</td><td><code>${esc(p.comando)}</code></td>
            <td>${esc(p.esperado)}</td><td>${esc(p.obtenido)}</td><td><code>${esc(p.nist)}</code></td>
            <td><button type="button" class="btn btn-sm ${p.estado === "Aprobada" ? "pill-ok" : "pill-err"}" onclick="togglePrueba(${i})">${esc(p.estado)}</button></td>
          </tr>`).join("")}</tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h2>Hallazgos Técnicos y Contraste NIST</h2><span class="pill pill-warn">${s.hallazgos.length} Hallazgos</span></div>
      <form id="form-hallazgo" class="form-grid">
        <div><label>ID</label><input name="id" placeholder="H-06" required></div>
        <div><label>Clasificación</label><select name="tipo"><option>Falla</option><option>Desviación</option><option>Comportamiento esperado</option><option>Riesgo</option></select></div>
        <div><label>Descripción</label><input name="descripcion" placeholder="Detalle del hallazgo" required></div>
        <div><label>Riesgo e Impacto</label><input name="impacto" placeholder="Impacto técnico y corrección" required></div>
        <div><label>RF / RNF</label><input name="requerimiento" placeholder="RNF-02" required></div>
        <div><label>Control NIST</label><input name="nist" placeholder="AC-6" required></div>
        <div style="align-self:end"><button type="submit" class="btn btn-primary btn-sm">Agregar Hallazgo</button></div>
      </form>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Clasificación</th><th>Descripción</th><th>Riesgo e Impacto</th><th>Req.</th><th>NIST</th><th></th></tr></thead>
          <tbody>${s.hallazgos.map((h, i) => `<tr>
            <td><strong>${esc(h.id)}</strong></td>
            <td><span class="pill ${h.tipo === "Comportamiento esperado" ? "pill-ok" : h.tipo === "Falla" ? "pill-err" : "pill-warn"}">${esc(h.tipo)}</span></td>
            <td>${esc(h.descripcion)}</td><td>${esc(h.impacto)}</td>
            <td><code>${esc(h.requerimiento)}</code></td><td><code>${esc(h.nist)}</code></td>
            <td><button class="btn btn-danger btn-sm" onclick="deleteHallazgo(${i})">✕</button></td>
          </tr>`).join("")}</tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h2>Análisis CIA (Confidencialidad, Integridad y Disponibilidad)</h2><span class="pill pill-info">Impacto Operativo</span></div>
      <div class="grid-3">
        <div class="cia-card c-conf"><h3 style="margin-top:0;color:#0284c7">Confidencialidad</h3><p style="margin:0;font-size:13px">${esc(s.analisisCIA.confidencialidad)}</p></div>
        <div class="cia-card c-int"><h3 style="margin-top:0;color:#8b5cf6">Integridad</h3><p style="margin:0;font-size:13px">${esc(s.analisisCIA.integridad)}</p></div>
        <div class="cia-card c-disp"><h3 style="margin-top:0;color:#10b981">Disponibilidad</h3><p style="margin:0;font-size:13px">${esc(s.analisisCIA.disponibilidad)}</p></div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-head"><h2>Coherencia con Gobierno TI</h2><span class="pill pill-ok">5 Dominios</span></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Dominio</th><th>Alineación e Implementación</th></tr></thead>
            <tbody>${s.gobiernoTI.map(g => `<tr><td><strong>${esc(g.dominio)}</strong></td><td>${esc(g.detalle)}</td></tr>`).join("")}</tbody>
          </table>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h2>Riesgos Residuales</h2><span class="pill pill-warn">${s.riesgosResiduales.length} Identificados</span></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Riesgo</th><th>Nivel</th><th>Impacto Continuidad</th></tr></thead>
            <tbody>${s.riesgosResiduales.map(r => `<tr><td><strong>${esc(r.id)}</strong></td><td>${esc(r.descripcion)}</td><td><span class="pill pill-warn">${esc(r.nivel)}</span></td><td>${esc(r.impacto)}</td></tr>`).join("")}</tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h2>Plan de Acciones de Mejora</h2><span class="pill pill-info">${s.accionesMejora.length} Acciones</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Riesgo</th><th>Acción Propuesta</th><th>Control NIST</th><th>Impacto Esperado</th></tr></thead>
          <tbody>${s.accionesMejora.map(a => `<tr><td><strong>${esc(a.id)}</strong></td><td><code>${esc(a.riesgoId)}</code></td><td>${esc(a.accion)}</td><td><code>${esc(a.nist)}</code></td><td>${esc(a.impacto)}</td></tr>`).join("")}</tbody>
        </table>
      </div>
    </div>`;

  document.getElementById("form-hallazgo").onsubmit = (e) => {
    e.preventDefault();
    s.hallazgos.push(Object.fromEntries(new FormData(e.target).entries()));
    ProjectStore.save();
    renderAll();
    showToast("Hallazgo técnico agregado.");
  };
}

window.togglePrueba = (idx) => {
  const p = ProjectStore.state.pruebas[idx];
  p.estado = p.estado === "Aprobada" ? "Fallida" : "Aprobada";
  ProjectStore.save();
  renderAll();
  showToast(`Prueba ${p.id} cambiada a ${p.estado}`);
};

window.deleteHallazgo = (idx) => {
  if (!confirm("¿Eliminar este hallazgo?")) return;
  ProjectStore.state.hallazgos.splice(idx, 1);
  ProjectStore.save();
  renderAll();
};

function renderDocumento() {
  document.getElementById("view-documento").innerHTML = `
    <div class="card">
      <div class="card-head">
        <h2>Vista Previa del Documento Técnico (Secciones 0 a 7)</h2>
        <button type="button" class="btn btn-primary" onclick="PDFGenerator.openPrintWindow(ProjectStore.state)">Descargar / Imprimir PDF</button>
      </div>
      <div class="pdf-preview-sheet">
        ${PDFGenerator.buildHTML(ProjectStore.state)}
      </div>
    </div>`;
}