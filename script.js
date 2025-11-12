// --- CONFIGURAÇÃO DO FIREBASE --- //
// Substitua com os dados do seu projeto no console Firebase:
const firebaseConfig = {
    apiKey: "SUA_API_KEY",
    authDomain: "SEU_AUTH_DOMAIN",
    databaseURL: "SUA_DATABASE_URL",
    projectId: "SEU_PROJECT_ID",
    storageBucket: "SEU_STORAGE_BUCKET",
    messagingSenderId: "SEU_MESSAGING_SENDER_ID",
    appId: "SEU_APP_ID"
};
// Inicializa Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// --- VARIÁVEIS E FUNÇÕES GLOBAIS --- //
let diretor = null;
let atividadesCampori = [
    { id: 1, nome: "A TRAVESSIA" },
    { id: 2, nome: "MARCHA DA VITÓRIA" },
    { id: 3, nome: "O PALÁCIO DA RAINHA" },
    { id: 4, nome: "O GRANDE PEIXE" },
    { id: 5, nome: "O NAUFRÁGIO" },
    { id: 6, nome: "O DESAFIO" }
];

// --- CADASTRO DO DIRETOR --- //
window.fazerCadastro = function() {
    let nome = document.getElementById('nomeDiretor').value.trim();
    let clube = document.getElementById('nomeClube').value.trim();
    let email = document.getElementById('emailDiretor').value.trim();
    if (!nome || !clube) {
        document.getElementById("cadastroStatus").textContent = "Preencha todos os campos obrigatórios.";
        return;
    }
    diretor = { nome, clube, email, inscricoes: [], espera: [] };
    document.getElementById("cadastroSection").style.display = "none";
    document.getElementById("atividadesSection").style.display = "block";
    document.getElementById("cadastroStatus").textContent = "";
    inscreverDiretorRealtime();
    renderPainelAtividades();
};

function inscreverDiretorRealtime() {
    db.ref('diretores/' + diretor.clube).set(diretor);
}

// --- RENDERIZAÇÃO DAS ATIVIDADES --- //
function renderPainelAtividades() {
    const painel = document.getElementById("atividadesPainel");
    painel.innerHTML = "";
    atividadesCampori.forEach(ativ => {
        const card = document.createElement("div");
        card.className = "atividade-card painel-real-time";
        card.innerHTML = `<h4>${ativ.nome}</h4>
            <button onclick="inscreverAtividade(${ativ.id})" class="btn">Inscrever clube nesta atividade</button>
            <div id="status-${ativ.id}"></div>`;
        painel.appendChild(card);
        atualizarStatusAtividade(ativ.id);
    });
}

function atualizarStatusAtividade(atividadeId) {
    db.ref('atividades/' + atividadeId).on('value', snap => {
        const dados = snap.val() || { inscritos: [], espera: [] };
        let statusDiv = document.getElementById("status-" + atividadeId);
        if (!statusDiv) return;
        let texto = `<div>Inscritos: ${dados.inscritos ? dados.inscritos.length : 0} | Espera: ${dados.espera ? dados.espera.length : 0}</div>`;
        if (dados.inscritos && dados.inscritos.includes(diretor?.clube)) {
            texto += `<span style="color:green;font-weight:bold;">Você está inscrito!</span>`;
        }
        if (dados.espera && dados.espera.includes(diretor?.clube)) {
            texto += `<span style="color:#ff9800;font-weight:bold;">Você está na lista de espera!</span>`;
        }
        statusDiv.innerHTML = texto;
        atualizarListas(dados);
    });
}

// --- INSCRIÇÃO EM ATIVIDADE (REALTIME) --- //
window.inscreverAtividade = function(atividadeId) {
    if (!diretor?.clube) return;
    const atividadeRef = db.ref("atividades/" + atividadeId);
    atividadeRef.transaction(function(atividade) {
        if (!atividade) {
            atividade = { inscritos: [], espera: [] };
        }
        if (atividade.inscritos.includes(diretor.clube) || atividade.espera.includes(diretor.clube)) {
            return atividade;
        }
        const maxVagas = 15;
        if (atividade.inscritos.length < maxVagas) {
            atividade.inscritos.push(diretor.clube);
            diretor.inscricoes.push(atividadeId);
            inscreverDiretorRealtime();
        } else {
            atividade.espera.push(diretor.clube);
            diretor.espera.push(atividadeId);
            inscreverDiretorRealtime();
        }
        return atividade;
    });
};

// --- LISTAS INSCRITOS E ESPERA DO CLUBE --- //
function atualizarListas(dados) {
    let inscricoes = [];
    let espera = [];
    atividadesCampori.forEach(ativ => {
        db.ref('atividades/' + ativ.id).once('value', snap => {
            const d = snap.val() || {};
            if (d.inscritos && d.inscritos.includes(diretor?.clube)) inscricoes.push(ativ.nome);
            if (d.espera && d.espera.includes(diretor?.clube)) espera.push(ativ.nome);
            document.getElementById("listaInscricoes").textContent = inscricoes.join(', ');
            document.getElementById("listaEspera").textContent = espera.join(', ');
        });
    });
}

// --- PAINEL DO INSTRUTOR (SENHA = "123456") --- //
window.loginInstrutor = function() {
    const senha = document.getElementById("senhaInstrutor").value;
    if (senha !== "123456") {
        alert("Senha incorreta!");
        return;
    }
    document.getElementById("painelInstrutor").style.display = "block";
    renderPainelInstrutor();
};

function renderPainelInstrutor() {
    let painel = document.getElementById("painelInstrutor");
    painel.innerHTML = "<h3>Painel Real-time do Instrutor</h3>";
    atividadesCampori.forEach(ativ => {
        db.ref('atividades/' + ativ.id).on('value', snap => {
            let dados = snap.val() || { inscritos: [], espera: [], realizados: [] };
            let card = document.createElement("div");
            card.className = "atividade-card";
            card.innerHTML = `
                <h4>${ativ.nome}</h4>
                <div>Inscritos: ${dados.inscritos.length} | Espera: ${dados.espera.length} | Realizados: ${dados.realizados ? dados.realizados.length : 0}</div>
                <ul>
                    ${dados.inscritos.map(clube =>
                        `<li>${clube} <button onclick="marcarRealizado(${ativ.id}, '${clube}')">✓ Marcar Realizado</button></li>`
                    ).join("")}
                </ul>
                <div><strong>Esperando:</strong> ${dados.espera.join(", ")}</div>
                <div><strong>Realizados:</strong> ${(dados.realizados || []).join(", ")}</div>
            `;
            painel.appendChild(card);
        });
    });
}

// Marcar clube como realizado
window.marcarRealizado = function(atividadeId, clube) {
    const ref = db.ref("atividades/" + atividadeId);
    ref.transaction(function(atividade) {
        if (!atividade) return;
        if (!atividade.realizados) atividade.realizados = [];
        let idx = atividade.inscritos.indexOf(clube);
        if (idx > -1) {
            atividade.inscritos.splice(idx, 1);
            atividade.realizados.push(clube);
            // Move da espera para inscritos
            if (atividade.espera.length > 0) {
                let proximoClube = atividade.espera.shift();
                atividade.inscritos.push(proximoClube);
            }
        }
        return atividade;
    });
};

// --- QR CODE INSCRIÇÃO --- //
document.addEventListener('DOMContentLoaded', function() {
    // Renderizar QR para cada atividade
    let qrcodesPanel = document.getElementById("qrcodesPainel");
    atividadesCampori.forEach(ativ => {
        let div = document.createElement("div");
        div.className = "qrcode";
        div.innerHTML = `<div id="qr-${ativ.id}"></div><span>${ativ.nome}</span>`;
        qrcodesPanel.appendChild(div);
        setTimeout(() => {
            if (!window.QRCode) {
                let script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
                script.onload = () =>
                    new QRCode(document.getElementById(`qr-${ativ.id}`), {
                        text: `atividade:${ativ.id}`,
                        width: 128,
                        height: 128
                    });
                document.body.appendChild(script);
            } else {
                new QRCode(document.getElementById(`qr-${ativ.id}`), {
                    text: `atividade:${ativ.id}`,
                    width: 128,
                    height: 128
                });
            }
        }, 120);
    });
});
