window.PDFGenerator = {
  esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  computeMetrics(s) {
    const totalTareas = s.tareas.length;
    const completadas = s.tareas.filter(t => t.estado === "Completada").length;
    const avance = totalTareas ? Math.round((completadas / totalTareas) * 100) : 0;
    const pruebasOk = s.pruebas.filter(p => p.estado === "Aprobada").length;
    return { totalTareas, completadas, avance, pruebasOk, totalPruebas: s.pruebas.length };
  },

  buildHTML(s) {
    const m = this.computeMetrics(s);
    const fechaGen = new Date().toLocaleString("es-CL");

    return `
    <div class="doc-sheet">
      <!-- SECCION 0: PORTADA -->
      <div class="cover-page">
        <div class="cover-inst">INACAP SEDE LA SERENA · ÁREA INFORMÁTICA, CIBERSEGURIDAD Y TELECOMUNICACIONES</div>
        <div class="cover-code">${this.esc(s.meta.asignatura)}</div>
        <h1>${this.esc(s.meta.evaluacion)}</h1>
        <p class="cover-sub">Caso Aplicado: <strong>${this.esc(s.problematica.organizacion)}</strong> — Arquitectura VPC-21 (web-21 / bd-21)</p>
        <table class="meta-table">
          <tr><th>Estudiante</th><td>${this.esc(s.meta.estudiante)}</td></tr>
          <tr><th>Número de Lista (NN)</th><td><strong>${this.esc(s.meta.numeroLista)}</strong></td></tr>
          <tr><th>Docente</th><td>${this.esc(s.meta.docente)}</td></tr>
          <tr><th>Sede</th><td>${this.esc(s.meta.sede)}</td></tr>
          <tr><th>Fecha y Hora de Generación</th><td>${this.esc(fechaGen)}</td></tr>
          <tr><th>URL Sistema Web (Cloudflare Pages)</th><td>${this.esc(s.meta.urlSistema)}</td></tr>
          <tr><th>URL Repositorio GitHub</th><td>${this.esc(s.meta.urlRepositorio)}</td></tr>
          <tr><th>Avance Global Registrado</th><td>${m.avance}% (${m.completadas}/${m.totalTareas} tareas completadas)</td></tr>
        </table>
      </div>

      <!-- SECCION 1: PLANIFICACION Y GESTION -->
      <h2>1. Planificación y Gestión del Proyecto</h2>
      <p><strong>Indicadores automáticos:</strong> Avance general del <strong>${m.avance}%</strong> (${m.completadas} de ${m.totalTareas} tareas completadas), ${s.controlesNist.length} controles NIST SP 800-53 implementados y ${m.pruebasOk}/${m.totalPruebas} pruebas de validación aprobadas.</p>
      <h3>1.1 Hitos del Proyecto</h3>
      <table>
        <thead><tr><th>ID</th><th>Hito</th><th>Fecha Objetivo</th><th>Estado</th></tr></thead>
        <tbody>
          ${s.hitos.map(h => `<tr><td>${this.esc(h.id)}</td><td>${this.esc(h.nombre)}</td><td>${this.esc(h.fecha)}</td><td>${this.esc(h.estado)}</td></tr>`).join("")}
        </tbody>
      </table>
      <h3>1.2 Cronograma de Tareas por Rol</h3>
      <table>
        <thead><tr><th>ID</th><th>Hito</th><th>Tarea</th><th>Rol Responsable</th><th>Inicio</th><th>Término</th><th>Dep.</th><th>Estado</th></tr></thead>
        <tbody>
          ${s.tareas.map(t => `<tr><td>${this.esc(t.id)}</td><td>${this.esc(t.hito)}</td><td>${this.esc(t.nombre)}</td><td>${this.esc(t.rol)}</td><td>${this.esc(t.inicio)}</td><td>${this.esc(t.fin)}</td><td>${this.esc(t.dependencia)}</td><td>${this.esc(t.estado)}</td></tr>`).join("")}
        </tbody>
      </table>

      <!-- SECCION 2: PROBLEMATICA Y REQUERIMIENTOS -->
      <h2>2. Problemática, Características Clave, Requerimientos y Limitaciones</h2>
      <p><strong>Contexto (${this.esc(s.problematica.organizacion)}):</strong> ${this.esc(s.problematica.contexto)}</p>
      <p><strong>Actores involucrados:</strong> ${this.esc((s.problematica.actores || []).join(" · "))}</p>
      <p><strong>Procesos afectados:</strong> ${this.esc((s.problematica.procesosAfectados || []).join(" · "))}</p>
      <p><strong>Necesidades críticas:</strong> ${this.esc((s.problematica.necesidadesCriticas || []).join(" · "))}</p>
      <h3>2.1 Características Clave del Problema Ligadas al Diseño</h3>
      <ul>${(s.problematica.caracteristicasClave || []).map(c => `<li>${this.esc(c)}</li>`).join("")}</ul>
      <h3>2.2 Requerimientos Funcionales y No Funcionales</h3>
      <table>
        <thead><tr><th>ID</th><th>Tipo</th><th>Categoría</th><th>Descripción</th><th>Control Asociado</th></tr></thead>
        <tbody>
          ${s.requerimientos.map(r => `<tr><td><strong>${this.esc(r.id)}</strong></td><td>${this.esc(r.tipo)}</td><td>${this.esc(r.categoria)}</td><td>${this.esc(r.descripcion)}</td><td>${this.esc(r.control)}</td></tr>`).join("")}
        </tbody>
      </table>
      <h3>2.3 Dependencias y Limitaciones Arquitectónicas</h3>
      <p><strong>Dependencias:</strong> ${this.esc((s.problematica.dependencias || []).join(" | "))}</p>
      <p><strong>Limitaciones y compensación:</strong> ${this.esc((s.problematica.limitaciones || []).join(" | "))}</p>

      <!-- SECCION 3: ALTERNATIVAS CLOUD -->
      <h2>3. Alternativas Cloud, Tabla Comparativa y Justificación</h2>
      <table>
        <thead><tr><th>Proveedor</th><th>Servicio Equivalente</th><th>Seguridad</th><th>Disponibilidad</th><th>Costo Mensual (Fuente)</th><th>Beneficios</th><th>Limitaciones y Riesgos</th></tr></thead>
        <tbody>
          ${s.alternativasCloud.map(a => `<tr><td><strong>${this.esc(a.proveedor)}</strong></td><td>${this.esc(a.servicio)}</td><td>${this.esc(a.seguridad)}</td><td>${this.esc(a.disponibilidad)}</td><td>${this.esc(a.costo)}</td><td>${this.esc(a.beneficios)}</td><td>${this.esc(a.limitaciones)}</td></tr>`).join("")}
        </tbody>
      </table>
      <p><strong>Selección Justificada (${this.esc(s.seleccionCloud.proveedor)}):</strong> ${this.esc(s.seleccionCloud.justificacion)}</p>
      <p><strong>Impacto en Gobierno TI:</strong> ${this.esc(s.seleccionCloud.impactoGobTI)}</p>

      <!-- SECCION 4: CONTROLES NIST -->
      <h2>4. Controles NIST SP 800-53 Rev. 5 e Integración por Capas</h2>
      <h3>4.1 Componentes Protegidos y Control de Acceso</h3>
      <table>
        <thead><tr><th>Componente</th><th>Rol Protector</th><th>Mecanismo Aplicado</th></tr></thead>
        <tbody>
          ${s.componentesAcceso.map(c => `<tr><td><strong>${this.esc(c.componente)}</strong></td><td>${this.esc(c.rol)}</td><td>${this.esc(c.mecanismo)}</td></tr>`).join("")}
        </tbody>
      </table>
      <h3>4.2 Matriz de Controles NIST Seleccionados</h3>
      <table>
        <thead><tr><th>Control</th><th>Nombre</th><th>Capa</th><th>Punto de Aplicación</th><th>Riesgo Mitigado</th><th>Req.</th><th>Impacto Técnico</th></tr></thead>
        <tbody>
          ${s.controlesNist.map(n => `<tr><td><strong>${this.esc(n.codigo)}</strong></td><td>${this.esc(n.nombre)}</td><td>${this.esc(n.capa)}</td><td>${this.esc(n.punto)}</td><td>${this.esc(n.riesgo)}</td><td>${this.esc(n.requerimiento)}</td><td>${this.esc(n.impacto)}</td></tr>`).join("")}
        </tbody>
      </table>

      <!-- SECCION 5: IMPLEMENTACION Y EVIDENCIAS -->
      <h2>5. Implementación Técnica, Topología y Bitácora de Evidencias</h2>
      <p><strong>Topología implementada:</strong> VPC-21 (<code>10.21.0.0/16</code>) en <code>us-east-1a</code> con subred pública <code>subnet-publica-21</code> (<code>10.21.1.0/24</code>, instancia <code>web-21</code> en <code>10.21.1.137</code>) y subred privada aislada <code>subnet-privada-21</code> (<code>10.21.2.0/24</code>, instancia <code>bd-21</code> en <code>10.21.2.187</code> sin IP pública ni ruta a Internet).</p>
      ${s.bitacora.map(b => `
        <div class="ev-box">
          <div class="ev-head"><strong>${this.esc(b.id)} · ${this.esc(b.titulo)}</strong> <span>[${this.esc(b.fecha)} | Ref: ${this.esc(b.referencia)} | Resp: ${this.esc(b.responsable)}]</span></div>
          <p>${this.esc(b.descripcion)}</p>
          ${b.comando ? `<pre>${this.esc(b.comando)}</pre>` : ""}
          ${(b.imagenData || b.imagenRuta) ? `<img src="${this.esc(b.imagenData || b.imagenRuta)}" alt="${this.esc(b.titulo)}" onerror="this.style.display='none'">` : ""}
        </div>
      `).join("")}

      <!-- SECCION 6: VALIDACION -->
      <h2>6. Validación, Verificación de Controles y Hallazgos</h2>
      <h3>6.1 Ejecución de Pruebas de Seguridad (P1–P9)</h3>
      <table>
        <thead><tr><th>ID</th><th>Objetivo</th><th>Comando / Acción</th><th>Esperado</th><th>Obtenido</th><th>NIST</th><th>Estado</th></tr></thead>
        <tbody>
          ${s.pruebas.map(p => `<tr><td><strong>${this.esc(p.id)}</strong></td><td>${this.esc(p.objetivo)}</td><td><code>${this.esc(p.comando)}</code></td><td>${this.esc(p.esperado)}</td><td>${this.esc(p.obtenido)}</td><td>${this.esc(p.nist)}</td><td><strong>${this.esc(p.estado)}</strong></td></tr>`).join("")}
        </tbody>
      </table>
      <h3>6.2 Hallazgos Técnicos y Contraste con NIST</h3>
      <table>
        <thead><tr><th>ID</th><th>Clasificación</th><th>Descripción</th><th>Riesgo e Impacto</th><th>RF/RNF</th><th>Control NIST</th></tr></thead>
        <tbody>
          ${s.hallazgos.map(h => `<tr><td><strong>${this.esc(h.id)}</strong></td><td>${this.esc(h.tipo)}</td><td>${this.esc(h.descripcion)}</td><td>${this.esc(h.impacto)}</td><td>${this.esc(h.requerimiento)}</td><td>${this.esc(h.nist)}</td></tr>`).join("")}
        </tbody>
      </table>

      <!-- SECCION 7: EVALUACION FINAL -->
      <h2>7. Evaluación Final: Análisis CIA, Riesgos Residuales, Gobierno TI y Mejoras</h2>
      <h3>7.1 Análisis CIA (Confidencialidad, Integridad y Disponibilidad)</h3>
      <table>
        <thead><tr><th>Dimensión</th><th>Controles Protectores e Impacto Operativo</th></tr></thead>
        <tbody>
          <tr><td><strong>Confidencialidad</strong></td><td>${this.esc(s.analisisCIA.confidencialidad)}</td></tr>
          <tr><td><strong>Integridad</strong></td><td>${this.esc(s.analisisCIA.integridad)}</td></tr>
          <tr><td><strong>Disponibilidad</strong></td><td>${this.esc(s.analisisCIA.disponibilidad)}</td></tr>
        </tbody>
      </table>
      <h3>7.2 Riesgos Residuales e Impacto en Continuidad</h3>
      <table>
        <thead><tr><th>ID</th><th>Riesgo Residual</th><th>Nivel</th><th>Impacto en Continuidad</th></tr></thead>
        <tbody>
          ${s.riesgosResiduales.map(r => `<tr><td><strong>${this.esc(r.id)}</strong></td><td>${this.esc(r.descripcion)}</td><td>${this.esc(r.nivel)}</td><td>${this.esc(r.impacto)}</td></tr>`).join("")}
        </tbody>
      </table>
      <h3>7.3 Coherencia con Gobierno TI</h3>
      <table>
        <thead><tr><th>Dominio</th><th>Alineación y Evidencia Implementada</th></tr></thead>
        <tbody>
          ${s.gobiernoTI.map(g => `<tr><td><strong>${this.esc(g.dominio)}</strong></td><td>${this.esc(g.detalle)}</td></tr>`).join("")}
        </tbody>
      </table>
      <h3>7.4 Plan de Acciones de Mejora</h3>
      <table>
        <thead><tr><th>ID</th><th>Riesgo Asociado</th><th>Acción de Mejora</th><th>Control NIST</th><th>Impacto Esperado</th></tr></thead>
        <tbody>
          ${s.accionesMejora.map(a => `<tr><td><strong>${this.esc(a.id)}</strong></td><td>${this.esc(a.riesgoId)}</td><td>${this.esc(a.accion)}</td><td>${this.esc(a.nist)}</td><td>${this.esc(a.impacto)}</td></tr>`).join("")}
        </tbody>
      </table>
    </div>`;
  },

  openPrintWindow(s) {
    const content = this.buildHTML(s);
    const win = window.open("", "_blank");
    if (!win) {
      alert("Activa las ventanas emergentes (pop-ups) para descargar el PDF técnico.");
      return;
    }
    win.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
      <title>Informe_Tecnico_TI3062_Lista_${s.meta.numeroLista}.pdf</title>
      <style>
        @page { size: A4; margin: 16mm; }
        body { font-family: Arial, sans-serif; color: #1e293b; font-size: 11px; line-height: 1.45; margin: 0; }
        .cover-page { page-break-after: always; padding: 30px 10px; border-top: 8px solid #0f4c81; }
        .cover-inst { font-size: 11px; font-weight: bold; color: #0284c7; letter-spacing: 0.5px; }
        .cover-code { font-size: 14px; font-weight: bold; color: #475569; margin-top: 8px; }
        .cover-page h1 { font-size: 24px; color: #0f4c81; margin: 14px 0 8px; }
        .cover-sub { font-size: 13px; color: #334155; margin-bottom: 24px; }
        h2 { color: #0f4c81; border-bottom: 2px solid #0f4c81; padding-bottom: 4px; margin-top: 22px; font-size: 15px; page-break-after: avoid; }
        h3 { color: #0369a1; margin: 12px 0 6px; font-size: 12px; page-break-after: avoid; }
        table { width: 100%; border-collapse: collapse; margin: 8px 0 14px; font-size: 10px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 7px; text-align: left; vertical-align: top; }
        th { background: #f1f5f9; color: #0f4c81; }
        .meta-table th { width: 34%; }
        .ev-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; margin-bottom: 10px; page-break-inside: avoid; }
        .ev-head { display: flex; justify-content: space-between; font-size: 10.5px; color: #0f4c81; margin-bottom: 4px; }
        pre { background: #f8fafc; border: 1px solid #e2e8f0; padding: 6px; font-size: 9.5px; white-space: pre-wrap; margin: 4px 0; }
        img { max-width: 100%; max-height: 250px; border: 1px solid #94a3b8; margin-top: 6px; display: block; }
        code { font-family: Consolas, monospace; font-size: 9.5px; }
      </style>
    </head><body>${content}<script>window.onload = () => { setTimeout(() => window.print(), 300); };<\/script></body></html>`);
    win.document.close();
  }
};
