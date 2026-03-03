import { api } from "./api";

function parseFilename(contentDisposition?: string): string | null {
  if (!contentDisposition) return null;

  // 1) RFC5987 format: filename*=UTF-8''encoded-name.ext
  const star = contentDisposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1]);
    } catch {
      return star[1];
    }
  }

  // 2) Basic format: filename="name.ext"
  const normal = contentDisposition.match(/filename\s*=\s*"([^"]+)"/i);
  if (normal?.[1]) return normal[1];

  // 3) Basic no quotes: filename=name.ext
  const noQuotes = contentDisposition.match(/filename\s*=\s*([^;]+)/i);
  if (noQuotes?.[1]) return noQuotes[1].trim();

  return null;
}

export async function downloadFileWithAuth(fileId: string, fallbackName = "download") {
  const res = await api.get(`/api/files/${fileId}/download`, {
    responseType: "blob"
  });

  const cd = res.headers["content-disposition"] as string | undefined;
  const headerName = parseFilename(cd);

  const filename = headerName || fallbackName;

  const blob = new Blob([res.data]);
  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();

  window.URL.revokeObjectURL(url);
}