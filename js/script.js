"use strict";

/* ============================================
   DonutMedia Estúdio Digital - script.js
   ============================================ */

/* ---------- CONFIGURAÇÃO ---------- */
// Formato: 55 (Brasil) + DDD + número. Exemplo: "5551999998888"
const WHATSAPP_NUMERO = "5500000000000";

/* ---------- RF09: eventos para o GTM/GA4 ---------- */
window.dataLayer = window.dataLayer || [];

function registrarEvento(nome, detalhes) {
  window.dataLayer.push(Object.assign({ event: nome }, detalhes || {}));
}

// Cada elemento com data-evento="..." registra um clique
document.querySelectorAll("[data-evento]").forEach(function (el) {
  el.addEventListener("click", function () {
    registrarEvento("clique_botao", { botao: el.getAttribute("data-evento") });
  });
});

/* ---------- Monta o link do WhatsApp com mensagem pré-preenchida ---------- */
function linkWhatsApp(mensagem) {
  return "https://wa.me/" + WHATSAPP_NUMERO + "?text=" + encodeURIComponent(mensagem);
}

// RF06: botão flutuante
document.querySelectorAll("[data-whatsapp]").forEach(function (a) {
  a.href = linkWhatsApp("Olá! Vim pelo site da DonutMedia e gostaria de saber mais.");
});

/* ---------- Menu do celular ---------- */
(function () {
  const botao = document.getElementById("menu-btn");
  const lista = document.getElementById("menu-lista");
  if (!botao || !lista) return;

  function alternar(abrir) {
    lista.classList.toggle("aberto", abrir);
    botao.setAttribute("aria-expanded", String(abrir));
    botao.setAttribute("aria-label", abrir ? "Fechar menu" : "Abrir menu");
  }

  botao.addEventListener("click", function () {
    alternar(!lista.classList.contains("aberto"));
  });

  // Fecha o menu ao clicar em um link
  lista.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () { alternar(false); });
  });
})();

/* ---------- RF04: máscara do WhatsApp ---------- */
function aplicarMascara(valor) {
  const n = valor.replace(/\D/g, "").slice(0, 11);
  const ddd = n.slice(0, 2);
  const resto = n.slice(2);

  if (n.length === 0) return "";
  if (n.length <= 2) return "(" + ddd;
  if (n.length <= 6) return "(" + ddd + ") " + resto;
  if (n.length <= 10) return "(" + ddd + ") " + resto.slice(0, 4) + "-" + resto.slice(4);
  return "(" + ddd + ") " + resto.slice(0, 5) + "-" + resto.slice(5);
}

/* ---------- RF03/RF04/RF05: formulário ---------- */
const form = document.getElementById("form-orcamento");

if (form) {
  const campoZap = document.getElementById("whatsapp");
  campoZap.addEventListener("input", function () {
    campoZap.value = aplicarMascara(campoZap.value);
  });

  // Regras de cada campo obrigatório
  const regras = [
    {
      id: "nome",
      valido: function (v) { return v.trim().length >= 5 && v.trim().split(/\s+/).length >= 2; },
      msg: "Informe seu nome completo (nome e sobrenome)."
    },
    {
      id: "loja",
      valido: function (v) { return v.trim().length >= 2; },
      msg: "Informe o nome da sua confeitaria ou loja."
    },
    {
      id: "whatsapp",
      valido: function (v) { return v.replace(/\D/g, "").length >= 10; },
      msg: "Informe o WhatsApp com DDD. Exemplo: (51) 99999-9999."
    },
    {
      id: "objetivo",
      valido: function (v) { return v !== ""; },
      msg: "Escolha o seu objetivo principal."
    }
  ];

  function mostrarErro(id, mensagem) {
    const campo = document.getElementById(id);
    const erro = document.getElementById("erro-" + id);
    campo.classList.toggle("invalido", mensagem !== "");
    campo.setAttribute("aria-invalid", mensagem !== "" ? "true" : "false");
    if (erro) erro.textContent = mensagem;
  }

  function validarCampo(regra) {
    const campo = document.getElementById(regra.id);
    const ok = regra.valido(campo.value);
    mostrarErro(regra.id, ok ? "" : regra.msg);
    return ok;
  }

  // Valida ao sair de cada campo
  regras.forEach(function (regra) {
    document.getElementById(regra.id).addEventListener("blur", function () {
      validarCampo(regra);
    });
  });

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();
    let primeiroInvalido = null;

    regras.forEach(function (regra) {
      if (!validarCampo(regra) && !primeiroInvalido) {
        primeiroInvalido = document.getElementById(regra.id);
      }
    });

    // Consentimento LGPD (RNF04)
    const lgpd = document.getElementById("lgpd");
    const erroLgpd = document.getElementById("erro-lgpd");
    if (!lgpd.checked) {
      erroLgpd.textContent = "Para continuar, aceite o termo de consentimento.";
      if (!primeiroInvalido) primeiroInvalido = lgpd;
    } else {
      erroLgpd.textContent = "";
    }

    if (primeiroInvalido) {
      primeiroInvalido.focus();
      registrarEvento("erro_formulario");
      return;
    }

    // Tudo certo: guarda os dados e vai para a tela de confirmação
    const lead = {
      nome: document.getElementById("nome").value.trim(),
      loja: document.getElementById("loja").value.trim(),
      whatsapp: campoZap.value,
      instagram: document.getElementById("instagram").value.trim(),
      objetivo: document.getElementById("objetivo").value
    };

    try {
      sessionStorage.setItem("donutmedia_lead", JSON.stringify(lead));
    } catch (e) { /* se o navegador bloquear, a página de obrigado usa mensagem genérica */ }

    registrarEvento("envio_formulario", { objetivo: lead.objetivo });

    /* RF05 (Make/Zapier): aqui entraria o envio dos dados ao webhook, por exemplo:
       fetch("https://hook.make.com/SEU_WEBHOOK", {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify(lead)
       });
       Na versão acadêmica, a integração é simulada pelo redirecionamento abaixo. */

    window.location.href = "obrigado.html";
  });
}

/* ---------- Tela 03: confirmação e redirecionamento (RF05) ---------- */
const contagem = document.getElementById("contagem");

if (contagem) {
  let nome = "";
  try {
    const lead = JSON.parse(sessionStorage.getItem("donutmedia_lead") || "{}");
    nome = lead.nome || "";
  } catch (e) { nome = ""; }

  const mensagem = nome
    ? "Olá! Meu nome é " + nome + " e acabei de solicitar um orçamento no site da DonutMedia."
    : "Olá! Acabei de solicitar um orçamento no site da DonutMedia.";

  const destino = linkWhatsApp(mensagem);
  document.getElementById("botao-whatsapp").href = destino;

  let segundos = 3;
  contagem.textContent = segundos;

  const relogio = setInterval(function () {
    segundos--;
    if (segundos <= 0) {
      clearInterval(relogio);
      window.location.href = destino;
    } else {
      contagem.textContent = segundos;
    }
  }, 1000);
}