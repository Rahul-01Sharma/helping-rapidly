export function downloadBlob(
  blob: Blob,
  fallbackFileName: string,
  contentDisposition?: string | null,
): void {
  let fileName = fallbackFileName;

  // Try to extract filename from Content-Disposition header, if backend exposes it
  if (contentDisposition) {
    const match = contentDisposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i);
    if (match?.[1]) {
      fileName = decodeURIComponent(match[1]);
    }
  }

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
