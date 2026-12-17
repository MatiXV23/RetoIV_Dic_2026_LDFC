/** Descarga de archivos generados en el navegador. */

export function descargarPdf(pdf: Uint8Array, partesNombre: (string | number)[]): void {
  const nombre = partesNombre
    .join('-')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const blobPart = new Uint8Array(pdf);
  const url = URL.createObjectURL(new Blob([blobPart], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${nombre}.pdf`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
