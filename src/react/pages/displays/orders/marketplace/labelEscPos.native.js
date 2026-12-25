// Label rasterization (pdf.js) only runs in the browser display; the native bundle skips pdf.js.
export const RENDER_OVERSAMPLING = 2

const unsupported = async () => {
  throw new Error('Etiqueta em impressora termica disponivel apenas no display web.')
}

export const rgbaToGray = () => new Uint8Array(0)
export const renderPdfPagesToGray = unsupported
export const buildThermalLabelJobs = unsupported
