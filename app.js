var clientes = [];

document.addEventListener("DOMContentLoaded", function () {
  carregarClientes();

  var cadastroForm = document.getElementById("cadastroForm");
  var form = document.getElementById("ctrForm");
  var successBox = document.getElementById("successBox");

  cadastroForm.addEventListener("submit", function (e) {
    e.preventDefault();

    var nome = document.getElementById("cadNome").value.trim();
    var telefone = document.getElementById("cadTelefone").value.trim();

    var cliente = {
      id: Date.now().toString() + "_" + Math.random().toString(16).slice(2),
      nome: nome,
      telefone: telefone,
      criadoEm: new Date().toISOString()
    };

    clientes.unshift(cliente);
    localStorage.setItem("clientes_ctr", JSON.stringify(clientes));

    cadastroForm.reset();
    carregarClientes();
    document.getElementById("clienteSelect").value = cliente.id;
    alert("Cliente cadastrado com sucesso ✅");
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var clienteId = document.getElementById("clienteSelect").value;
    var cliente = clientes.find(function (c) { return c.id === clienteId; });

    if (!cliente) {
      alert("Selecione um cliente cadastrado.");
      return;
    }

    var dados = {
      id: Date.now().toString() + "_" + Math.random().toString(16).slice(2),
      clienteId: cliente.id,
      nome: cliente.nome,
      telefone: cliente.telefone,
      placa: document.getElementById("placa").value.trim().toUpperCase(),
      obra: document.getElementById("obra").value.trim(),
      endereco: document.getElementById("endereco").value.trim(),
      material: document.getElementById("material").value,
      status: "Pendente",
      botStatus: "Aguardando abertura",
      criadoEm: new Date().toISOString()
    };

    var lista = JSON.parse(localStorage.getItem("solicitacoes_ctr") || "[]");
    lista.unshift(dados);
    localStorage.setItem("solicitacoes_ctr", JSON.stringify(lista));

    form.classList.add("hidden");
    successBox.classList.remove("hidden");
  });
});

function carregarClientes() {
  clientes = JSON.parse(localStorage.getItem("clientes_ctr") || "[]");
  var select = document.getElementById("clienteSelect");
  if (!select) return;

  select.innerHTML = '<option value="">Selecione seu cadastro</option>';

  clientes.forEach(function (c) {
    var option = document.createElement("option");
    option.value = c.id;
    option.textContent = c.nome + " - " + c.telefone;
    select.appendChild(option);
  });
}

function novaSolicitacao() {
  document.getElementById("ctrForm").reset();
  document.getElementById("successBox").classList.add("hidden");
  document.getElementById("ctrForm").classList.remove("hidden");
  carregarClientes();
}
