const STORAGE_KEY = "ti3062_21_proyecto_state_v1";

const DEFAULT_DATA = {
  meta: {
    asignatura: "T13062 - Gestión de Seguridad de la Información",
    evaluacion: "Evaluación 4 – Proyecto Integrador de Seguridad en Infraestructura Cloud y Redes",
    sede: "INACAP Sede La Serena",
    docente: "Daniel Ruz Moreno",
    estudiante: "Sebastián Ignacio Zárate Tapia",
    numeroLista: "21",
    urlSistema: "https://ti3062-21.pages.dev",
    urlRepositorio: "https://github.com/sebastianzarate05/ti3062-21",
    fechaActualizacion: new Date().toISOString().slice(0, 10)
  },
  hitos: [],
  tareas: [],
  problematica: {
    organizacion: "Centro Médico ValleSalud",
    contexto: "",
    actores: [],
    procesosAfectados: [],
    necesidadesCriticas: [],
    caracteristicasClave: [],
    dependencias: [],
    limitaciones: []
  },
  requerimientos: [],
  alternativasCloud: [],
  seleccionCloud: { proveedor: "Amazon Web Services (AWS Academy)", justificacion: "", impactoGobTI: "" },
  componentesAcceso: [],
  controlesNist: [],
  bitacora: [],
  pruebas: [],
  hallazgos: [],
  analisisCIA: { confidencialidad: "", integridad: "", disponibilidad: "" },
  riesgosResiduales: [],
  gobiernoTI: [],
  accionesMejora: []
};

window.ProjectStore = {
  state: structuredClone(DEFAULT_DATA),

  async init() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        this.state = { ...structuredClone(DEFAULT_DATA), ...JSON.parse(saved) };
        return;
      } catch (e) {
        console.warn("Error leyendo localStorage, cargando archivo base:", e);
      }
    }
    await this.loadFromRepo();
  },

  async loadFromRepo() {
    try {
      const res = await fetch("./data/proyecto-21.json?t=" + Date.now());
      if (res.ok) {
        const json = await res.json();
        if (json && json.meta) {
          this.state = { ...structuredClone(DEFAULT_DATA), ...json };
          this.save();
        }
      }
    } catch (e) {
      console.warn("No se pudo cargar ./data/proyecto-21.json:", e);
    }
  },

  save() {
    this.state.meta.fechaActualizacion = new Date().toISOString().slice(0, 10);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  },

  exportJSON() {
    const blob = new Blob([JSON.stringify(this.state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "proyecto-21.json";
    a.click();
    URL.revokeObjectURL(a.href);
  },

  importJSON(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed.meta) throw new Error("El archivo JSON no contiene la estructura válida del proyecto.");
          this.state = { ...structuredClone(DEFAULT_DATA), ...parsed };
          this.save();
          resolve(this.state);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error("Error al leer el archivo."));
      reader.readAsText(file);
    });
  },

  compressImage(file, maxWidth = 1100, quality = 0.78) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/webp", quality));
        };
        img.onerror = reject;
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
};
