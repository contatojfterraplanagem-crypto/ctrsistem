var SENHA_ADMIN = "1234";

// Quando hospedar o backend, troque pelo link dele.
// Exemplo: https://seu-backend.onrender.com
var BOT_API_URL = "http://localhost:3000";

var solicitacoes = [];
var clientes = [];

document.addEventListener("DOMContentLoaded", function () {
  if (localStorage.getItem("admin_ctr_logado") === "sim") {
    abrirPainel();
  }

  window.addEventListener("storage", function (event) {
    if ((event.key === "solicitacoes_ctr" || event.key === "clientes_ctr") && localStorage.getItem("admin_ctr_logado") === "sim") {
      carregar();
      mostrarAvisoAtualizacao("Sistema atualizado ✅");
    }
  });

  setInterval(function () {
    if (localStorage.getItem("admin_ctr_logado") === "sim") {
      var novas = JSON.parse(localStorage.getItem("solicitacoes_ctr") || "[]");
      var novosClientes = JSON.parse(localStorage.getItem("clientes_ctr") || "[]");
      if (JSON.stringify(novas) !== JSON.stringify(solicitacoes) || JSON.stringify(novosClientes) !== JSON.stringify(clientes)) {
        solicitacoes = novas;
        clientes = novosClientes;
        renderizar();
      }
    }
  }, 2000);
});

function entrarAdmin() {
  var senha = document.getElementById("senha").value;

  if (senha !== SENHA_ADMIN) {
    alert("Senha incorreta. A senha padrão é 1234.");
    return;
  }

  localStorage.setItem("admin_ctr_logado", "sim");
  abrirPainel();
}

function abrirPainel() {
  document.getElementById("loginBox").classList.add("hidden");
  document.getElementById("adminBox").classList.remove("hidden");
  carregar();
}

function sairAdmin() {
  localStorage.removeItem("admin_ctr_logado");
  location.reload();
}

function carregar() {
  solicitacoes = JSON.parse(localStorage.getItem("solicitacoes_ctr") || "[]");
  clientes = JSON.parse(localStorage.getItem("clientes_ctr") || "[]");
  renderizar();
}

function renderizar() {
  atualizarContadores();

  var lista = document.getElementById("lista");
  var buscaEl = document.getElementById("busca");
  var statusEl = document.getElementById("statusFiltro");

  var busca = buscaEl ? buscaEl.value.toLowerCase() : "";
  var statusFiltro = statusEl ? statusEl.value : "";

  var filtradas = solicitacoes.filter(function (s) {
    var texto = ((s.nome || "") + " " + (s.telefone || "") + " " + (s.placa || "") + " " + (s.obra || "") + " " + (s.endereco || "") + " " + (s.material || "")).toLowerCase();
    var passaBusca = texto.indexOf(busca) !== -1;
    var passaStatus = !statusFiltro || s.status === statusFiltro;
    return passaBusca && passaStatus;
  });

  if (!filtradas.length) {
    lista.innerHTML = '<div class="empty">Nenhuma solicitação encontrada.</div>';
    return;
  }

  lista.innerHTML = filtradas.map(function (s) {
    return `
      <article class="item">
        <span class="badge ${classeStatus(s.status)}">${escapeHtml(s.status || "Pendente")}</span>
        <h3>${escapeHtml(s.nome)}</h3>
        <p><strong>WhatsApp cadastrado:</strong> ${escapeHtml(s.telefone || "Não informado")}</p>
        <p><strong>Placa:</strong> ${escapeHtml(s.placa)}</p>
        <p><strong>Obra:</strong> ${escapeHtml(s.obra)}</p>
        <p><strong>Endereço:</strong> ${escapeHtml(s.endereco)}</p>
        <p><strong>Material:</strong> ${escapeHtml(s.material)}</p>
        <p><strong>Bot:</strong> ${escapeHtml(s.botStatus || "Aguardando abertura")}</p>
        <p><strong>Data:</strong> ${formatarData(s.criadoEm)}</p>

        <div class="item-actions">
          <button class="bot-button" onclick="marcarAbertoEnviarBot('${s.id}')">CTR Aberto + Enviar Bot Automático</button>
          <button class="quick-pending" onclick="alterarStatus('${s.id}', 'Pendente')">Pendente</button>
          <select onchange="alterarStatus('${s.id}', this.value)">
            <option ${s.status === "Pendente" ? "selected" : ""}>Pendente</option>
            <option ${s.status === "Aberto" ? "selected" : ""}>Aberto</option>
            <option ${s.status === "Finalizado" ? "selected" : ""}>Finalizado</option>
          </select>
          <button class="secondary" onclick="excluir('${s.id}')">Excluir</button>
        </div>
      </article>
    `;
  }).join("");
}

async function marcarAbertoEnviarBot(id) {
  var s = solicitacoes.find(function (item) { return item.id === id; });
  if (!s) return;

  alterarStatusLocal(id, "Aberto", "Enviando mensagem automática...");

  try {
    var resposta = await fetch(BOT_API_URL + "/enviar-ctr-aberta", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        nome: s.nome,
        telefone: s.telefone,
        placa: s.placa,
        obra: s.obra,
        material: s.material
      })
    });

    var data = await resposta.json();

    if (!resposta.ok || !data.ok) {
      throw new Error(data.erro || "Erro ao enviar mensagem.");
    }

    alterarStatusLocal(id, "Aberto", "Mensagem automática enviada ✅");
    mostrarAvisoAtualizacao("CTR aberta e mensagem enviada ✅");
  } catch (erro) {
    alterarStatusLocal(id, "Aberto", "Erro no bot: configure/hospede o backend");
    alert("A CTR foi marcada como Aberto, mas o bot automático não enviou. Verifique se o backend está ligado e configurado.");
  }
}

function alterarStatusLocal(id, status, botStatus) {
  solicitacoes = solicitacoes.map(function (s) {
    if (s.id === id) {
      s.status = status;
      if (botStatus) s.botStatus = botStatus;
    }
    return s;
  });
  salvar();
  renderizar();
}

function mostrarClientes() {
  if (!clientes.length) {
    alert("Nenhum cliente cadastrado ainda.");
    return;
  }

  var texto = clientes.map(function (c, i) {
    return (i + 1) + ". " + c.nome + " - " + c.telefone;
  }).join("\n");

  alert("CLIENTES CADASTRADOS:\n\n" + texto);
}

function alterarStatus(id, status) {
  alterarStatusLocal(id, status);
}

function excluir(id) {
  if (!confirm("Deseja excluir esta solicitação?")) return;
  solicitacoes = solicitacoes.filter(function (s) {
    return s.id !== id;
  });
  salvar();
  renderizar();
}

function limparTudo() {
  if (!confirm("Deseja apagar todas as solicitações deste navegador?")) return;
  solicitacoes = [];
  salvar();
  renderizar();
}

function salvar() {
  localStorage.setItem("solicitacoes_ctr", JSON.stringify(solicitacoes));
}

function exportarCSV() {
  var linhas = [
    ["Nome", "Telefone", "Placa", "Obra", "Endereço", "Material", "Status", "Bot", "Data"]
  ];

  solicitacoes.forEach(function (s) {
    linhas.push([s.nome, s.telefone, s.placa, s.obra, s.endereco, s.material, s.status, s.botStatus, formatarData(s.criadoEm)]);
  });

  var csv = linhas.map(function (linha) {
    return linha.map(function (campo) {
      return '"' + String(campo || "").replace(/"/g, '""') + '"';
    }).join(";");
  }).join("\n");

  var blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url;
  a.download = "solicitacoes-ctr.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function atualizarContadores() {
  var total = solicitacoes.length;
  var pendentes = solicitacoes.filter(function (s) {
    return (s.status || "Pendente") === "Pendente";
  }).length;
  var abertos = solicitacoes.filter(function (s) {
    return s.status === "Aberto";
  }).length;

  var totalEl = document.getElementById("totalSolicitacoes");
  var pendentesEl = document.getElementById("totalPendentes");
  var abertosEl = document.getElementById("totalAbertos");

  if (totalEl) totalEl.innerText = total;
  if (pendentesEl) pendentesEl.innerText = pendentes;
  if (abertosEl) abertosEl.innerText = abertos;
}

function classeStatus(status) {
  status = status || "Pendente";
  if (status === "Pendente") return "pendente";
  if (status === "Aberto") return "aberto";
  if (status === "Finalizado") return "finalizado";
  return "";
}

function mostrarAvisoAtualizacao(texto) {
  var antigo = document.getElementById("avisoAtualizacao");
  if (antigo) antigo.remove();

  var aviso = document.createElement("div");
  aviso.id = "avisoAtualizacao";
  aviso.innerText = texto || "Atualizado ✅";
  aviso.style.position = "fixed";
  aviso.style.right = "18px";
  aviso.style.bottom = "18px";
  aviso.style.background = "#fff";
  aviso.style.color = "#000";
  aviso.style.padding = "14px 18px";
  aviso.style.borderRadius = "14px";
  aviso.style.fontWeight = "900";
  aviso.style.boxShadow = "0 10px 40px rgba(0,0,0,.35)";
  aviso.style.zIndex = "9999";

  document.body.appendChild(aviso);

  setTimeout(function () {
    aviso.remove();
  }, 3000);
}

function formatarData(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("pt-BR");
}

function escapeHtml(texto) {
  return String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
