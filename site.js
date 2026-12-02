"use strict";
(() => {
  const config = window.SHINYBOX;
  const byId = id => document.getElementById(id);
  const email = String(config.email || "").trim().replace(/[\r\n?&#]/g, "");
  const number = String(config.whatsapp || "").replace(/\D/g, "");
  const hasWhatsapp = /^\d{7,15}$/.test(number);
  function mailLink(body, subject) {
    return "mailto:" + email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }
  function whatsappLink(message) {
    return "https://wa.me/" + number + (message ? "?text=" + encodeURIComponent(message) : "");
  }
  function openExternal(url) {
    const link = document.createElement("a");
    link.href = url;
    if (url.startsWith("https:")) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    document.body.append(link);
    link.click();
    link.remove();
  }
  function validURL(value) {
    if (!value) return null;
    try {
      const address = new URL(value);
      return address.protocol === "https:" ? address : null;
    } catch { return null; }
  }

  const menu = byId("navigation");
  const menuToggle = byId("menu-toggle");
  function toggleMenu(open) {
    menu.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  }
  menuToggle.addEventListener("click", () => toggleMenu(!menu.classList.contains("open")));
  menu.addEventListener("click", () => toggleMenu(false));
  document.addEventListener("click", event => {
    if (!event.target.closest(".mast")) toggleMenu(false);
  });

  document.querySelectorAll("[data-email-public]").forEach(link => {
    link.textContent = email || "Nous contacter";
    link.href = email ? "mailto:" + email : "#reservation";
  });
  const card = ficheShinybox(config);
  document.querySelectorAll("[data-tel-public]").forEach(link => {
    link.href = "tel:+" + card.phone;
    link.textContent = /^33\d{9}$/.test(card.phone)
      ? ("0" + card.phone.slice(2)).match(/.{2}/g).join(" ") : "+" + card.phone;
  });
  const qrImage = byId("qr-contact");
  qrImage.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(card.qr.createSvgTag(5, 20));
  byId("sauver-fiche").href = "data:text/vcard;charset=utf-8," + encodeURIComponent(card.vcard);
  byId("sauver-qr").addEventListener("click", event => {
    const tile = 20, margin = 4, count = card.qr.getModuleCount();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = (count + 2 * margin) * tile;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = "#000";
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (card.qr.isDark(row,col)) ctx.fillRect((col + margin)*tile,(row + margin)*tile,tile,tile);
      }
    }
    event.currentTarget.href = canvas.toDataURL("image/png");
  });
  const film = byId("film");
  const play = byId("lire-film");
  const youtube = validURL(config.videoYoutube);
  let videoId = "";
  if (youtube && ["www.youtube.com", "youtube.com", "m.youtube.com", "youtu.be"].includes(youtube.hostname)) {
    videoId = youtube.hostname === "youtu.be" ? youtube.pathname.slice(1) :
      (youtube.searchParams.get("v") || youtube.pathname.match(/^\/(?:shorts|embed)\/([^/]+)$/)?.[1] || "");
  }
  const youtubeLink = byId("youtube-externe");
  if (/^[\w-]{11}$/.test(videoId)) {
    youtubeLink.href = "https://www.youtube.com/watch?v=" + videoId;
    youtubeLink.hidden = false;
  }
  play.addEventListener("click", () => {
    play.hidden = true;
    film.focus();
    film.play().catch(() => { film.controls = true; });
  });

  const quote = byId("citation");
  const author = byId("auteur");
  const entries = [{ citation: quote.textContent, auteur: author.textContent },
    ...(config.autresTemoignages || [])];
  const dots = [...document.querySelectorAll(".dots button")];
  dots.forEach((dot, index) => {
    const item = entries[index];
    if (!item?.citation || !item.auteur) return;
    dot.disabled = false;
    dot.setAttribute("aria-label", "Afficher le témoignage de " + item.auteur);
    dot.addEventListener("click", () => {
      quote.textContent = item.citation;
      author.textContent = item.auteur;
      dots.forEach((button, position) => button.setAttribute("aria-pressed", String(index === position)));
    });
  });

  const google = validURL(config.formulaireGoogle);
  const googleForm = google && (
    google.hostname === "forms.gle" ||
    (google.hostname === "docs.google.com" && /^\/forms\/(?:u\/\d+\/)?d\/(?:e\/)?[\w-]+\/viewform\/?$/.test(google.pathname))
  ) ? google : null;
  const fields = ["prenom", "nom", "email", "type", "date", "lieu", "participants", "forfait", "animateurs"];
  const usePrefill = googleForm?.hostname === "docs.google.com" &&
    fields.every(field => /^entry\.\d+$/.test(config.champsGoogle?.[field]));
  const form = byId("demande");
  if (usePrefill && !/^entry\.\d+$/.test(config.champsGoogle?.telephone || "")) {
    form.elements.telephone.closest("label").hidden = true;
  }
  if (googleForm && !usePrefill) {
    form.hidden = true;
    const external = byId("form-externe");
    external.hidden = false;
    external.querySelector("a").href = googleForm.href;
  }
  const directKey = String(config.cleFormulaireWeb3 || "").trim();
  const primary = byId("devis-principal");
  const countFields = ["participants", "animateurs"];
  for (const name of countFields) {
    const select = form.elements[name];
    const exact = form.elements[name + "Exact"];
    const sync = () => {
      const custom = select.value === "autre";
      exact.disabled = !custom;
      exact.required = custom;
      exact.closest("label").hidden = !custom;
    };
    select.addEventListener("change", sync);
    sync();
    window.addEventListener("pageshow", sync);
  }
  byId("devis-whatsapp").hidden = usePrefill || !email || !hasWhatsapp;
  if (usePrefill) {
    byId("devis-principal").textContent = "Continuer dans Google Forms";
    byId("confirmation-canal").textContent = "Relisez et envoyez votre demande dans Google Forms.";
  } else if (directKey) {
    primary.textContent = "Envoyer ma demande";
    byId("confirmation-canal").textContent = "Votre demande de devis sera envoyée directement à Shinybox. Vous pouvez aussi choisir WhatsApp.";
  } else if (!email && hasWhatsapp) {
    byId("devis-principal").textContent = "Ouvrir WhatsApp";
  }
  const feedback = byId("suite-demande");
  form.addEventListener("input", () => { feedback.hidden = true; });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (primary.disabled || !form.reportValidity()) return;
    const values = new FormData(form);
    for (const name of countFields) {
      if (values.get(name) === "autre") values.set(name, values.get(name + "Exact"));
    }
    const viaWhatsapp = hasWhatsapp && event.submitter?.value === "whatsapp";
    let nextUrl;
    let info;
    const message = [
      "Bonjour Shinybox,", "", "Je souhaite réserver une borne photo.",
      "Prénom : " + values.get("prenom"), "Nom de famille : " + values.get("nom"),
      "E-mail : " + values.get("email"),
      ...(values.get("telephone")?.trim() ? ["Téléphone : " + values.get("telephone").trim()] : []),
      "Type d’évènement : " + values.get("type"),
      "Date de l’évènement : " + values.get("date").split("-").reverse().join("/"),
      "Lieu de l’évènement : " + values.get("lieu").trim(),
      "Nombre de participants : " + values.get("participants"),
      "Forfait d’impression : " + values.get("forfait"),
      "Nombre d’animateurs : " + values.get("animateurs")
    ].join("\n");
    if (usePrefill) {
      const url = new URL(googleForm);
      fields.forEach(field => url.searchParams.set(config.champsGoogle[field], values.get(field)));
      const phoneKey = config.champsGoogle?.telephone;
      if (/^entry\.\d+$/.test(phoneKey || "") && values.get("telephone")?.trim()) {
        url.searchParams.set(phoneKey, values.get("telephone").trim());
      }
      nextUrl = url.href;
      info = "Relisez votre demande dans Google Forms, puis validez l’envoi.";
    } else if (directKey && !viaWhatsapp) {
      if (values.get("botcheck")) return;
      primary.disabled = true;
      primary.textContent = "Envoi en cours…";
      byId("devis-whatsapp").disabled = true;
      feedback.hidden = false;
      feedback.querySelector("p").textContent = "Transmission de votre demande…";
      feedback.querySelector("a").hidden = true;
      try {
        const response = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: {"Content-Type": "application/json", "Accept": "application/json"},
          body: JSON.stringify({
            access_key: directKey,
            subject: "Nouvelle demande de devis Shinybox",
            from_name: "Site Shinybox",
            email: values.get("email"),
            name: [values.get("prenom"), values.get("nom")].join(" "),
            message
          })
        });
        const result = await response.json();
        if (!response.ok || result.success !== true) throw new Error("Envoi non confirmé");
        info = "Merci ! Votre demande de devis a bien été envoyée à Shinybox. Notre équipe vous recontactera.";
        form.reset();
        for (const name of countFields) form.elements[name].dispatchEvent(new Event("change"));
      } catch {
        info = "L’envoi n’a pas pu être confirmé. Vos réponses sont conservées. Vous pouvez réessayer ou choisir WhatsApp.";
      } finally {
        primary.disabled = false;
        primary.textContent = "Envoyer ma demande";
        byId("devis-whatsapp").disabled = false;
      }
    } else if (email && !viaWhatsapp) {
      nextUrl = mailLink(message, "Demande de réservation Shinybox");
      info = "Confirmez l’envoi du brouillon dans votre messagerie.";
    } else if (hasWhatsapp) {
      nextUrl = whatsappLink(message);
      info = "Confirmez l’envoi de votre demande dans WhatsApp.";
    } else {
      info = "La réception des demandes est momentanément indisponible.";
    }
    feedback.hidden = false;
    feedback.querySelector("p").textContent = info;
    const alternative = feedback.querySelector("a");
    alternative.hidden = !hasWhatsapp || !email || Boolean(usePrefill) || viaWhatsapp || Boolean(directKey);
    if (!alternative.hidden) {
      alternative.href = whatsappLink(message);
      alternative.target = "_blank";
      alternative.rel = "noopener noreferrer";
    }
    if (nextUrl) openExternal(nextUrl);
  });

  const bubble = byId("contact-flottant");
  const panel = byId("contact-fenetre");
  const messageInput = byId("message");
  const status = byId("aide-contact");
  const channelMail = byId("canal-email");
  const channelWhatsapp = byId("canal-whatsapp");
  const sendMessage = byId("envoi-message");
  let channel = email ? "email" : "whatsapp";
  channelMail.hidden = !email;
  channelWhatsapp.hidden = !hasWhatsapp;
  bubble.hidden = !email && !hasWhatsapp;
  function setChannel(value) {
    channel = value;
    byId("carte-whatsapp").hidden = value !== "whatsapp";
    byId("message-form").hidden = value === "whatsapp";
    byId("ouvrir-whatsapp").href = whatsappLink(messageInput.value.trim());
    status.hidden = true;
    channelMail.setAttribute("aria-pressed", String(value === "email"));
    channelWhatsapp.setAttribute("aria-pressed", String(value === "whatsapp"));
  }
  setChannel(channel);
  function setPanel(open) {
    panel.hidden = !open;
    bubble.hidden = open;
    bubble.setAttribute("aria-expanded", String(open));
    if (open) byId("fermer-contact").focus({ preventScroll: true });
    else bubble.focus({ preventScroll: true });
  }
  function say(text) {
    status.textContent = text;
    status.hidden = false;
  }
  function sendChat() {
    const body = messageInput.value.trim();
    if (channel === "whatsapp") {
      say("Vous pouvez poursuivre la conversation dans WhatsApp.");
      openExternal(whatsappLink(body));
    } else {
      say("Votre messagerie s’ouvre. Vous pouvez y relire votre e-mail et l’envoyer.");
      openExternal(mailLink(body, "Contacter Shinybox"));
    }
  }
  bubble.addEventListener("click", () => setPanel(true));
  byId("fermer-contact").addEventListener("click", () => setPanel(false));
  channelMail.addEventListener("click", () => { setChannel("email"); messageInput.focus(); });
  channelWhatsapp.addEventListener("click", () => setChannel("whatsapp"));
  function showSend() { sendMessage.hidden = !messageInput.value.trim(); }
  messageInput.addEventListener("input", showSend);
  byId("message-form").addEventListener("submit", event => {
    event.preventDefault();
    if (messageInput.value.trim()) sendChat();
  });
  byId("emoji").addEventListener("click", () => {
    if (messageInput.value.length <= messageInput.maxLength - 2) {
      const pos = messageInput.selectionStart ?? messageInput.value.length;
      messageInput.setRangeText("😊", pos, messageInput.selectionEnd ?? pos, "end");
      showSend();
    }
    messageInput.focus();
  });
  byId("piece").addEventListener("click", () => {
    say("Ajoutez votre pièce jointe dans " + (channel === "email" ? "votre application de messagerie." : "la conversation WhatsApp."));
    openExternal(channel === "email" ? mailLink(messageInput.value, "Pièce jointe pour Shinybox") : whatsappLink(messageInput.value));
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (!panel.hidden) setPanel(false);
    if (menu.classList.contains("open")) { toggleMenu(false); menuToggle.focus(); }
  });

  const legal = byId("informations");
  const home = byId("contenu");
  const articles = Array.from(legal.querySelectorAll("article"));
  let homeScroll = 0;
  if (config.hebergeur) byId("identite-hebergeur").textContent = config.hebergeur;
  if (config.mediateur) byId("identite-mediateur").textContent = config.mediateur;
  const homeTitle = document.title;
  function route() {
    const target = byId(location.hash.slice(1));
    const article = articles.find(page => page === target);
    const wasOnLegalPage = !legal.hidden;
    if (article && !wasOnLegalPage) homeScroll = window.scrollY;
    legal.hidden = !article;
    home.hidden = Boolean(article);
    for (const page of articles) page.hidden = page !== article;
    if (article) {
      const title = article.querySelector("h1");
      document.title = title.textContent + " | Shinybox";
      window.scrollTo(0, 0);
      title.focus({preventScroll:true});
    } else {
      document.title = homeTitle;
      if (wasOnLegalPage) {
        if (target) target.scrollIntoView();
        else window.scrollTo(0, homeScroll);
      }
    }
  }
  window.addEventListener("hashchange", route);
  route();
})();
