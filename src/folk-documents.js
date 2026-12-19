import { pieceGeometry } from "./piece-geometry.js";
import { drawModel } from "./piece-preview.js";
import { drawSize } from "./size-drawing.js";
import { imagePdf } from "./invoice.js";
import { usd } from "./catalogue.js";

async function photograph(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
export async function downloadDocument(order, kind) {
  const invoice = kind === "invoice";
  const { piece, maker, spec } = order;
  const image = await photograph(piece.photo);
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const c = canvas.getContext("2d");
  c.fillStyle = "#fcfaf5";
  c.fillRect(0, 0, 1240, 1754);
  function line(text, x, y, size, font = "sans-serif", color = "#293528", max = 1080) {
    c.fillStyle = color;
    c.font = size + "px " + font;
    c.fillText(text, x, y, max);
  }
  line("Form & Folk", 82, 110, 56, "Georgia");
  line(invoice ? "Commission invoice" : "Product specification", 82, 216, 60, "Georgia");
  line("FF-" + order.id.toUpperCase(), 82, 282, 23);
  line(new Date(order.date).toLocaleDateString("en-US", { dateStyle: "long" }), 82, 322, 25);
  c.drawImage(image, 82, 386, 445, 445);
  line("Reference design", 82, 865, 23);
  line(piece.name, 580, 474, 42, "Georgia", "#293528", 590);
  line("Commissioned by", 580, 571, 23);
  line(order.customer, 580, 615, 32, "sans-serif", "#293528", 590);
  line("Fabrication by", 580, 693, 23);
  line(maker.name, 580, 735, 32);
  line(maker.city, 580, 780, 25);
  const rows = [
    ["Model detail", spec.style], ["Material / finish", spec.material + " / " + spec.finish],
    ["Width × depth × height", [spec.width, spec.depth, spec.height].join(" × ") + " cm"],
    ...(invoice ? [["Quantity", "1"], ["Unit price (USD)", usd(order.amount)], ["Total (USD)", usd(order.amount)]]
      : [["Maker specialty", maker.role], ["Care", order.care]]),
  ];
  let y = 965;
  for (const [label, value] of rows) {
    c.fillStyle = "#d9d7cd";
    c.fillRect(82, y - 40, 1076, 2);
    line(label, 82, y, 24);
    if (label === "Care") {
      let row = "";
      c.font = "26px sans-serif";
      for (const word of value.split(" ")) {
        if (c.measureText(row + word).width > 700) { line(row, 430, y, 26); y += 35; row = ""; }
        row += word + " ";
      }
      line(row, 430, y, 26);
    } else line(value, 430, y, 30, "sans-serif", "#293528", 725);
    y += 86;
  }
  if (!invoice) {
    const diagram = document.createElement("canvas");
    diagram.width = 800;
    diagram.height = 160;
    drawSize(diagram, spec);
    c.drawImage(diagram, 82, 1422, 700, 140);
    const model = document.createElement("canvas");
    model.width = 470;
    model.height = 265;
    drawModel(model, pieceGeometry(piece, spec), spec, { yaw: -.54, pitch: .32 }, false);
    c.drawImage(model, 816, 1408, 340, 192);
  }
  line(invoice ? "Demo order · No payment is due." : "Measurements describe the finished piece. Photo shows the reference model.", 82, 1630, 25);
  const jpeg = Uint8Array.from(atob(canvas.toDataURL("image/jpeg", 0.92).split(",")[1]), c => c.charCodeAt(0));
  const url = URL.createObjectURL(imagePdf(jpeg, canvas.width, canvas.height));
  const a = document.createElement("a");
  a.href = url;
  a.download = "form-and-folk-" + kind + "-" + order.id + ".pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
