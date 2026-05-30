
export function convertToCSV(data: any[], headers: { key: string; label: string }[]) {
  const csvRows = [];
  
  // Add headers
  csvRows.push(headers.map(h => `"${h.label}"`).join(','));
  
  // Add data rows
  for (const row of data) {
    const values = headers.map(header => {
      const val = getNestedValue(row, header.key);
      const escaped = ('' + (val ?? '')).replace(/"/g, '""');
      return `"${escaped}"`;
    });
    csvRows.push(values.join(','));
  }
  
  return csvRows.join('\n');
}

function getNestedValue(obj: any, path: string) {
  return path.split('.').reduce((acc, part) => acc && acc[part], obj);
}

export function downloadCSV(csvContent: string, fileName: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
