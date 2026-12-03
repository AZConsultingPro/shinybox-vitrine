// Les coordonnées utilisées à l’écran, dans la vCard et dans le QR sont communes.
function ficheShinybox(config) {
  const phone = String(config.whatsapp || "").replace(/\D/g, "");
  const email = String(config.email || "").split(",")[0].trim();
  const escape = value => value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([;,])/g, "\\$1");
  const publicSite = /^https?:\/\//i.test(config.sitePublic || "") ? config.sitePublic.replace(/[\r\n]/g, "") : "";
  const web = /^https?:$/.test(location.protocol) ? new URL("#acces-devis", location.href).href : (publicSite ? publicSite + "#acces-devis" : "");
  const lines = [
    "BEGIN:VCARD", "VERSION:3.0", "N:ShinyBox;;;;", "FN:ShinyBox", "ORG:ShinyBox",
    "TITLE:Location de photobooth événementiel",
    phone && "TEL;TYPE=WORK,CELL:+" + phone,
    email && "EMAIL;TYPE=INTERNET,WORK:" + escape(email),
    web && "URL:" + web,
    "NOTE:Location de photobooth à Paris et en Île-de-France pour vos évènements.",
    "END:VCARD"
  ];
  // En vCard, une ligne de plus de 75 octets continue après CRLF et une espace.
  function fold(line) {
    const encoder = new TextEncoder();
    let result = "", length = 0;
    for (const ch of line) {
      const bytes = encoder.encode(ch).length;
      if (length + bytes > 75) { result += "\r\n "; length = 1; }
      result += ch;
      length += bytes;
    }
    return result;
  }
  const vcard = lines.filter(Boolean).map(fold).join("\r\n") + "\r\n";
  qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
  const qr = qrcode(0, "M");
  qr.addData(vcard);
  qr.make();
  return { vcard, qr, phone };
}
