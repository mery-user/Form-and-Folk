// A single A4 page rendered with browser fonts, including accented and Arabic names.
export function downloadInvoice(order) {
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fffefb";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  let y = 116;
  function paragraph(text, size = 28, color = "#302d28") {
    ctx.fillStyle = color;
    ctx.font = size + "px sans-serif";
    let line = "";
    for (const word of text.split(/\s+/u)) {
      if (line && ctx.measureText(line + " " + word).width > 1070) {
        ctx.fillText(line, 82, y, 1070);
        y += size * 1.42;
        line = "";
      }
      line += (line ? " " : "") + word;
    }
    ctx.fillText(line, 82, y, 1070);
    y += size * 1.42;
  }
  paragraph("Form & Folk", 52, "#365646");
  paragraph("Facture de démonstration", 40);
  paragraph("Référence " + order.id, 25);
  paragraph(new Date(order.date).toLocaleDateString("fr-FR"), 25);
  y += 50;
  paragraph("Artisan", 22, "#726e63");
  paragraph(order.maker + " · " + order.city);
  paragraph("Client", 22, "#726e63");
  paragraph(order.customer);
  y += 50;
  paragraph(order.category, 22, "#726e63");
  paragraph(order.furniture, 36);
  if (order.details) paragraph(order.details);
  y += 50;
  paragraph("Quantité · 1 meuble");
  paragraph("Total · " + new Intl.NumberFormat("fr-MA").format(order.amount) + " MAD", 38, "#365646");
  paragraph("Simulation locale. Aucun paiement exigible.", 23);

  const jpeg = Uint8Array.from(atob(canvas.toDataURL("image/jpeg", 0.92).split(",")[1]), c => c.charCodeAt(0));
  const blob = imagePdf(jpeg, canvas.width, canvas.height);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "form-and-folk-invoice-" + order.id + ".pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function imagePdf(jpeg, width, height) {
  const parts = [], offsets = [0];
  let bytes = 0;
  function write(part) {
    parts.push(part);
    bytes += typeof part === "string" ? part.length : part.byteLength;
  }
  function object(number, ...body) {
    offsets[number] = bytes;
    write(number + " 0 obj\n");
    for (const part of body) write(part);
    write("\nendobj\n");
  }
  write("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Count 1 /Kids [3 0 R] >>");
  object(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Sheet 4 0 R >> >> /Contents 5 0 R >>");
  object(4, "<< /Type /XObject /Subtype /Image /Width " + width + " /Height " + height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpeg.length + " >>\nstream\n", jpeg, "\nendstream");
  const draw = "q 595 0 0 842 0 0 cm /Sheet Do Q\n";
  object(5, "<< /Length " + draw.length + " >>\nstream\n" + draw + "endstream");
  const start = bytes;
  write("xref\n0 6\n0000000000 65535 f \n");
  for (const at of offsets.slice(1)) write(String(at).padStart(10, "0") + " 00000 n \n");
  write("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + start + "\n%%EOF\n");
  return new Blob(parts, { type: "application/pdf" });
}
