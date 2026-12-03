document.addEventListener("DOMContentLoaded", async () => {
  await ProjectStore.init();
  bindGlobalEvents();
  renderAll();
});

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 3000);
}

function esc(str) {
  return PDFGenerator.esc(str);
}

function bindGlobalEvents() {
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
      showToast("Proyecto restaurado correctamente desde JSON.");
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

  const roles = ["Administración", "Desarrollo", "Auditoría"];
  const resumenRoles = roles.map(r => {
    const list = s.tareas.filter(t => t.rol === r);
    const ok = list.filter(t => t.estado === "Completada").length;
    return `<tr><td><strong>${r}</strong></td><td>${list.length}</td><td>${ok}</td><td>${list.length ? Math.round((ok / list.length) * 100) : 0}%</td></tr>`;
  }).join("");

  document.getElementById("view-resumen").innerHTML = `
    <div class="kpi-grid">
      <div class="kpi"><div class="label">Avance Global</div><div class="val">${m.avance}%</div><div class="sub">${m.completadas} de ${m.totalTareas} tareas completadas</div></div>
      <div class="kpi"><div class="label">Estado de Tareas</div><div class="val">${m.completadas} / ${enProgreso} / ${pendientes}</div><div class="sub">Completadas / En curso / Pendientes</div></div>
      <div class="kpi"><div class="label">Controles NIST 800-53</div><div class="val">${s.controlesNist.length}</div><div class="sub">Identidad, Red, App y Proveedor</div></div>
      <div class="kpi"><div class="label">Pruebas Validadas</div><div class="val">${m.pruebasOk} / ${m.totalPruebas}</div><div class="sub">${fallidas} fallida(s) documentada(s)</div></div>
      <div class="kpi"><div class="label">Riesgos Residuales</div><div class="val">${s.riesgosResiduales.length}</div><div class="sub">${s.accionesMejora.length} acciones de mejora vinculadas</div></div>
    </div>
    <div class="grid-2">
      <div class="card">
        <h2>Distribución de Trabajo por Rol Funcional</h2>
        <table><thead><tr><th>Rol</th><th>Total</th><th>Completadas</th><th>% Avance</th></tr></thead><tbody>${resumenRoles}</tbody></table>
      </div>
      <div class="card">
        <h2>Resumen de Arquitectura Desplegada (AWS Academy)</h2>
        <table>
          <tbody>
            <tr><th>VPC y Región</th><td>VPC-21 (<code>10.21.0.0/16</code>) · <code>us-east-1a</code></td></tr>
            <tr><th>Subred Pública</th><td><code>subnet-publica-21</code> (<code>10.21.1.0/24</code>) → <code>web-21</code> (<code>10.21.1.137</code>)</td></tr>
            <tr><th>Subred Privada</th><td><code>subnet-privada-21</code> (<code>10.21.2.0/24</code>) → <code>bd-21</code> (<code>10.21.2.187</code>, aislada)</td></tr>
            <tr><th>Endurecimiento SO</th><td>Grupos funcionales, usuarios *21, ED25519 + TOTP, UFW, LUKS <code>/respaldos</code>, <code>auditd</code></td></tr>
            <tr><th>Aplicación Caso</th><td>${esc(s.problematica.organizacion)} (PHP + MariaDB <code>ti3062_21</code> + respaldo diario <code>cron</code>)</td></tr>
          </tbody>
        </table>
      </div>
    </div>`;
}

function renderPlanificacion() {
  const s = ProjectStore.state;
  document.getElementById("view-planificacion").innerHTML = `
    <div class="card">
      <h2>Datos Generales del Proyecto (Editables para Defensa en Vivo)</h2>
      <div class="form-grid">
        <div><label>Estudiante</label><input id="meta-estudiante" value="${esc(s.meta.estudiante)}"></div>
        <div><label>Número de Lista</label><input id="meta-lista" value="${esc(s.meta.numeroLista)}"></div>
        <div><label>Docente</label><input id="meta-docente" value="${esc(s.meta.docente)}"></div>
        <div><label>URL Sistema Web</label><input id="meta-url-sys" value="${esc(s.meta.urlSistema)}"></div>
        <div><label>URL Repositorio GitHub</label><input id="meta-url-repo" value="${esc(s.meta.urlRepositorio)}"></div>
      </div>
      <button type="button" class="btn btn-primary btn-sm" id="btn-save-meta">Guardar Metadatos</button>
    </div>
    <div class="card">
      <h2>Agregar Nueva Tarea</h2>
      <form id="form-tarea" class="form-grid">
        <div><label>ID</label><input name="id" placeholder="T-17" required></div>
        <div><label>Hito</label><input name="hito" placeholder="H4 - Validación" required></div>
        <div><label>Descripción Tarea</label><input name="nombre" placeholder="Detalle de actividad" required></div>
        <div><label>Rol</label><select name="rol"><option>Administración</option><option>Desarrollo</option><option>Auditoría</option></select></div>
        <div><label>Inicio</label><input type="date" name="inicio" required></div>
        <div><label>Término</label><input type="date" name="fin" required></div>
        <div><label>Dependencia</label><input name="dependencia" value="T-16"></div>
        <div><label>Estado</label><select name="estado"><option>Completada</option><option>En progreso</option><option>Pendiente</option></select></div>
        <div style="align-self:end"><button type="submit" class="btn btn-primary btn-sm">Agregar Tarea</button></div>
      </form>
      <table>
        <thead><tr><th>ID</th><th>Hito</th><th>Tarea</th><th>Rol</th><th>Inicio</th><th>Término</th><th>Dep.</th><th>Estado</th><th>Acción</th></tr></thead>
        <tbody>
          ${s.tareas.map((t, i) => `<tr>
            <td><strong>${esc(t.id)}</strong></td><td>${esc(t.hito)}</td><td>${esc(t.nombre)}</td><td>${esc(t.rol)}</td>
            <td>${esc(t.inicio)}</td><td>${esc(t.fin)}</td><td>${esc(t.dependencia)}</td>
            <td><span class="pill ${t.estado === "Completada" ? "pill-ok" : "pill-warn"}">${esc(t.estado)}</span></td>
            <td><button class="btn btn-secondary btn-sm" onclick="toggleTarea(${i})">Cambiar Estado</button></td>
          </tr>`).join("")}
        </tbody>
      </table>
    </div>`;

  document.getElementById("btn-save-meta").onclick = () => {
    s.meta.estudiante = document.getElementById("meta-estudiante").value;
    s.meta.numeroLista = document.getElementById("meta-lista").value;
    s.meta.docente = document.getElementById("meta-docente").value;
    s.meta.urlSistema = document.getElementById("meta-url-sys").value;
    s.meta.urlRepositorio = document.getElementById("meta-url-repo").value;
    ProjectStore.save();
    renderAll();
    showToast("Metadatos actualizados (se reflejarán en el PDF).");
  };

  document.getElementById("form-tarea").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    s.tareas.push(Object.fromEntries(fd.entries()));
    ProjectStore.save();
    renderAll();
    showToast("Tarea agregada.");
  };
}

window.toggleTarea = (idx) => {
  const estados = ["Pendiente", "En progreso", "Completada"];
  const cur = ProjectStore.state.tareas[idx].estado;
  ProjectStore.state.tareas[idx].estado = estados[(estados.indexOf(cur) + 1) % estados.length];
  ProjectStore.save();
  renderAll();
};

function renderProblematica() {
  const s = ProjectStore.state;
  document.getElementById("view-problematica").innerHTML = `
    <div class="card">
      <h2>Problemática del Caso: ${esc(s.problematica.organizacion)}</h2>
      <p>${esc(s.problematica.contexto)}</p>
      <div class="grid-2">
        <div><h3>Actores</h3><ul>${(s.problematica.actores || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div><h3>Procesos Afectados</h3><ul>${(s.problematica.procesosAfectados || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div><h3>Características Clave Ligadas al Diseño</h3><ul>${(s.problematica.caracteristicasClave || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div><h3>Dependencias y Limitaciones</h3><ul>${(s.problematica.limitaciones || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
      </div>
    </div>
    <div class="card">
      <h2>Requerimientos Funcionales (RF) y No Funcionales (RNF)</h2>
      <form id="form-req" class="form-grid">
        <div><label>ID</label><input name="id" placeholder="RNF-07" required></div>
        <div><label>Tipo</label><select name="tipo"><option>RF</option><option>RNF</option></select></div>
        <div><label>Categoría</label><input name="categoria" placeholder="Seguridad / Disponibilidad" required></div>
        <div><label>Descripción</label><input name="descripcion" placeholder="Detalle técnico" required></div>
        <div><label>Control NIST</label><input name="control" placeholder="SC-28" required></div>
        <div style="align-self:end"><button type="submit" class="btn btn-primary btn-sm">Agregar Req.</button></div>
      </form>
      <table>
        <thead><tr><th>ID</th><th>Tipo</th><th>Categoría</th><th>Descripción</th><th>Control Asociado</th></tr></thead>
        <tbody>${s.requerimientos.map(r => `<tr><td><strong>${esc(r.id)}</strong></td><td>${esc(r.tipo)}</td><td>${esc(r.categoria)}</td><td>${esc(r.descripcion)}</td><td><span class="pill pill-info">${esc(r.control)}</span></td></tr>`).join("")}</tbody>
      </table>
    </div>`;

  document.getElementById("form-req").onsubmit = (e) => {
    e.preventDefault();
    s.requerimientos.push(Object.fromEntries(new FormData(e.target).entries()));
    ProjectStore.save();
    renderAll();
    showToast("Requerimiento registrado.");
  };
}

function renderCloud() {
  const s = ProjectStore.state;
  document.getElementById("view-cloud").innerHTML = `
    <div class="card">
      <h2>Comparativa Cloud y Multicloud</h2>
      <table>
        <thead><tr><th>Proveedor</th><th>Servicio Equivalente</th><th>Seguridad</th><th>Disponibilidad</th><th>Costo Mensual (Fuente)</th><th>Beneficios</th><th>Limitaciones / Riesgos</th></tr></thead>
        <tbody>${s.alternativasCloud.map(a => `<tr><td><strong>${esc(a.proveedor)}</strong></td><td>${esc(a.servicio)}</td><td>${esc(a.seguridad)}</td><td>${esc(a.disponibilidad)}</td><td>${esc(a.costo)}</td><td>${esc(a.beneficios)}</td><td>${esc(a.limitaciones)}</td></tr>`).join("")}</tbody>
      </table>
    </div>
    <div class="card">
      <h2>Selección Justificada y Alineación con Gobierno TI</h2>
      <p><strong>Proveedor seleccionado:</strong> ${esc(s.seleccionCloud.proveedor)}</p>
      <p>${esc(s.seleccionCloud.justificacion)}</p>
      <p><strong>Impacto en Gobierno TI:</strong> ${esc(s.seleccionCloud.impactoGobTI)}</p>
    </div>`;
}

function renderNist() {
  const s = ProjectStore.state;
  document.getElementById("view-nist").innerHTML = `
    <div class="card">
      <h2>Componentes con Control de Acceso</h2>
      <table>
        <thead><tr><th>Componente</th><th>Rol Protector</th><th>Mecanismo Implementado</th></tr></thead>
        <tbody>${s.componentesAcceso.map(c => `<tr><td><strong>${esc(c.componente)}</strong></td><td>${esc(c.rol)}</td><td>${esc(c.mecanismo)}</td></tr>`).join("")}</tbody>
      </table>
    </div>
    <div class="card">
      <h2>Controles NIST SP 800-53 Rev. 5</h2>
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
      <table>
        <thead><tr><th>Código</th><th>Nombre</th><th>Capa</th><th>Punto</th><th>Riesgo Mitigado</th><th>Req.</th><th>Impacto</th></tr></thead>
        <tbody>${s.controlesNist.map(n => `<tr><td><strong>${esc(n.codigo)}</strong></td><td>${esc(n.nombre)}</td><td><span class="pill pill-info">${esc(n.capa)}</span></td><td>${esc(n.punto)}</td><td>${esc(n.riesgo)}</td><td>${esc(n.requerimiento)}</td><td>${esc(n.impacto)}</td></tr>`).join("")}</tbody>
      </table>
    </div>`;

  document.getElementById("form-nist").onsubmit = (e) => {
    e.preventDefault();
    s.controlesNist.push(Object.fromEntries(new FormData(e.target).entries()));
    ProjectStore.save();
    renderAll();
    showToast("Control NIST agregado.");
  };
}

function renderBitacora() {
  const s = ProjectStore.state;
  document.getElementById("view-bitacora").innerHTML = `
    <div class="card">
      <h2>Registrar Configuración / Evidencia en Bitácora</h2>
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
      <h2>Bitácora Cronológica de Implementación (${s.bitacora.length} evidencias)</h2>
      ${s.bitacora.map((b, idx) => `
        <div class="evidencia-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong>${esc(b.id)} · ${esc(b.titulo)}</strong>
            <div>
              <span class="pill pill-info">${esc(b.fecha)} · ${esc(b.referencia)} · ${esc(b.responsable)}</span>
              <label class="btn btn-secondary btn-sm" style="display:inline-block;margin:0;cursor:pointer">
                Adjuntar / Cambiar Imagen
                <input type="file" accept="image/*" hidden onchange="attachEvidenceImage(${idx}, this)">
              </label>
            </div>
          </div>
          <p style="margin:6px 0">${esc(b.descripcion)}</p>
          ${b.comando ? `<code>${esc(b.comando)}</code>` : ""}
          ${(b.imagenData || b.imagenRuta) ? `<img class="evidencia-img" src="${esc(b.imagenData || b.imagenRuta)}" alt="${esc(b.titulo)}" onerror="this.style.display='none'">` : ""}
        </div>
      `).join("")}
    </div>`;

  document.getElementById("form-bitacora").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const item = Object.fromEntries(fd.entries());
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
  showToast("Captura adjuntada a " + ProjectStore.state.bitacora[idx].id);
};

function renderValidacion() {
  const s = ProjectStore.state;
  document.getElementById("view-validacion").innerHTML = `
    <div class="card">
      <h2>Pruebas de Validación de Seguridad (P1–P9)</h2>
      <table>
        <thead><tr><th>ID</th><th>Objetivo</th><th>Comando</th><th>Esperado</th><th>Obtenido</th><th>NIST</th><th>Estado</th></tr></thead>
        <tbody>${s.pruebas.map(p => `<tr><td><strong>${esc(p.id)}</strong></td><td>${esc(p.objetivo)}</td><td><code>${esc(p.comando)}</code></td><td>${esc(p.esperado)}</td><td>${esc(p.obtenido)}</td><td>${esc(p.nist)}</td><td><span class="pill ${p.estado === "Aprobada" ? "pill-ok" : "pill-err"}">${esc(p.estado)}</span></td></tr>`).join("")}</tbody>
      </table>
    </div>
    <div class="card">
      <h2>Hallazgos Técnicos y Contraste NIST</h2>
      <table>
        <thead><tr><th>ID</th><th>Clasificación</th><th>Descripción</th><th>Riesgo e Impacto</th><th>Req.</th><th>NIST</th></tr></thead>
        <tbody>${s.hallazgos.map(h => `<tr><td><strong>${esc(h.id)}</strong></td><td><span class="pill pill-warn">${esc(h.tipo)}</span></td><td>${esc(h.descripcion)}</td><td>${esc(h.impacto)}</td><td>${esc(h.requerimiento)}</td><td>${esc(h.nist)}</td></tr>`).join("")}</tbody>
      </table>
    </div>
    <div class="grid-2">
      <div class="card">
        <h2>Análisis CIA</h2>
        <p><strong>Confidencialidad:</strong> ${esc(s.analisisCIA.confidencialidad)}</p>
        <p><strong>Integridad:</strong> ${esc(s.analisisCIA.integridad)}</p>
        <p><strong>Disponibilidad:</strong> ${esc(s.analisisCIA.disponibilidad)}</p>
      </div>
      <div class="card">
        <h2>Coherencia con Gobierno TI</h2>
        <ul>${s.gobiernoTI.map(g => `<li><strong>${esc(g.dominio)}:</strong> ${esc(g.detalle)}</li>`).join("")}</ul>
      </div>
    </div>
    <div class="card">
      <h2>Riesgos Residuales y Acciones de Mejora</h2>
      <table>
        <thead><tr><th>ID</th><th>Riesgo Residual</th><th>Nivel</th><th>Impacto en Continuidad</th></tr></thead>
        <tbody>${s.riesgosResiduales.map(r => `<tr><td><strong>${esc(r.id)}</strong></td><td>${esc(r.descripcion)}</td><td>${esc(r.nivel)}</td><td>${esc(r.impacto)}</td></tr>`).join("")}</tbody>
      </table>
      <h3>Acciones de Mejora</h3>
      <table>
        <thead><tr><th>ID</th><th>Riesgo</th><th>Acción Propuesta</th><th>Control NIST</th><th>Impacto Esperado</th></tr></thead>
        <tbody>${s.accionesMejora.map(a => `<tr><td><strong>${esc(a.id)}</strong></td><td>${esc(a.riesgoId)}</td><td>${esc(a.accion)}</td><td>${esc(a.nist)}</td><td>${esc(a.impacto)}</td></tr>`).join("")}</tbody>
      </table>
    </div>`;
}

function renderDocumento() {
  document.getElementById("view-documento").innerHTML = `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="margin:0;border:none">Vista Previa del Documento Técnico (Secciones 0 a 7)</h2>
        <button type="button" class="btn btn-primary" onclick="PDFGenerator.openPrintWindow(ProjectStore.state)">Descargar PDF Ahora</button>
      </div>
      <div style="border:1px solid #cbd5e1;padding:18px;border-radius:8px;background:#fff">
        ${PDFGenerator.buildHTML(ProjectStore.state)}
      </div>
    </div>`;
}
