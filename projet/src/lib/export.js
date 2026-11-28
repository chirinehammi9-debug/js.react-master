function escapeCell(value) {
  const text = String(value ?? "");
  if (/[";\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function downloadCsv(filename, rows, columns) {
  const header = columns.map((column) => escapeCell(column.label)).join(";");
  const body = rows
    .map((row) => columns.map((column) => escapeCell(column.value(row))).join(";"))
    .join("\n");
  const csv = `\uFEFF${header}\n${body}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function stationsToCsv(stations) {
  downloadCsv(`ev-tunisia-bornes-${new Date().toISOString().slice(0, 10)}.csv`, stations, [
    { label: "ID", value: (station) => station.id },
    { label: "Nom", value: (station) => station.name },
    { label: "Opérateur", value: (station) => station.operator },
    { label: "Ville", value: (station) => station.city },
    { label: "Adresse", value: (station) => station.address },
    { label: "Puissance (kW)", value: (station) => station.power },
    { label: "Prix (DT/kWh)", value: (station) => station.price },
    { label: "Connecteur", value: (station) => station.connector },
    { label: "État", value: (station) => station.status },
    { label: "Places libres", value: (station) => station.spots },
    { label: "Latitude", value: (station) => station.lat },
    { label: "Longitude", value: (station) => station.lng }
  ]);
}
