/* =====================================================
   ENTRE NÓS — IA TURBO (carregar DEPOIS do ia.js)
   - Entende gírias/abreviações (vc, pq, tbm, n, tô...)
   - Corrige erros de digitação (até 2 letras em palavras longas)
   - Letras alongadas: "tristeeee" -> "triste"
   - Zoeira leve (kkk, mano, teste, piada...) SEM brincar
     quando há sinais de medo, ameaça, controle etc.
   - Tom calmo para CAIXA ALTA, emoji sozinho, mensagem repetida,
     xingamentos à IA e desabafo com palavrão
   - Resumo da conversa + MENSAGEM PRONTA para enviar a alguém
     de confiança (copiar com um clique)
===================================================== */
(function () {
    "use strict";

    const GIRIA = {
        vc: "voce", vcs: "voces", pq: "porque", pk: "porque", tbm: "tambem", tb: "tambem",
        n: "nao", naum: "nao", s: "sim", msm: "mesmo", q: "que", td: "tudo", tds: "todos",
        blz: "beleza", ctz: "certeza", cmg: "comigo", ctg: "contigo", nd: "nada",
        mt: "muito", mto: "muito", hj: "hoje", to: "estou", ta: "esta", obg: "obrigado",
        vlw: "valeu", pfv: "por favor", pf: "por favor", namo: "namoro", mn: "mano",
        dps: "depois", agr: "agora", qnd: "quando", oq: "o que", sdds: "saudade"
    };

    const EXTRA = ("namoro namorado namorada ficante relacao relacionamento ex briga brigamos discutimos " +
        "discussao terminar casal ciumes celular mensagem mensagens conversa amigos familia escola " +
        "preocupada preocupado ansiedade ansiosa ansioso nervosa nervoso estresse estressada raiva " +
        "ajudar ajuda socorro desabafar desabafo explicar entender aconteceu acontecendo acontece " +
        "sempre nunca algumas vezes frequentemente parceiro parceira pessoa medo sozinha sozinho " +
        "chorando triste cansada machuca machucou grita gritou ofende respeito respeitada").split(" ");

    const ROTULOS = {
        controle: "controlado(a) nas minhas decisões", medo: "com medo", pressao: "pressionado(a)",
        isolamento: "afastado(a) das pessoas", humilhacao: "humilhado(a)", ameaca: "inseguro(a)",
        tristeza: "triste", confusao: "confuso(a)", ciume: "sufocado(a) por ciúmes",
        culpa: "culpado(a)", termino: "mal com o fim da relação", autoestima: "mal comigo mesmo(a)"
    };

    const SENSIVEIS = ["ameaca", "medo", "pressao", "controle", "humilhacao", "isolamento"];

    const TXT = {
        zoeira: [
            "Kkk, aqui o clima é leve também! Mas me conta: tem algo na sua cabeça hoje?",
            "Opa, tô vendo que o astral tá bom. Quer aproveitar e falar de algo que anda te incomodando?",
            "Salve! Pode brincar à vontade, só não esquece que eu também escuto coisa séria quando precisar."
        ],
        zoeiraSerio: [
            "Fico feliz em ver um sorriso, mas quero ter certeza de que você está bem com o que contou antes. Como está agora?",
            "Tudo bem rir um pouco, isso também ajuda. Só não quero deixar de lado o que você me contou. Quer continuar?"
        ],
        piada: [
            "Por que o livro de matemática ficou triste? Porque tinha muitos problemas. 😄 Agora me conta: e os seus, quer dividir comigo?",
            "O que o zero disse pro oito? 'Belo cinto!' 😄 Se quiser falar de algo sério depois, eu tô aqui."
        ],
        teste: [
            "Tô aqui, funcionando 100%! 💜 Pode escrever o que quiser.",
            "Alô, alô! Recebido. Sobre o que você gostaria de conversar?"
        ],
        insulto: [
            "Posso mesmo não ter entendido direito, sou uma IA simples. Mas quero ouvir você. O que está te incomodando?",
            "Tudo bem desabafar até comigo. Se algo te deixou irritado(a), me conta o que foi."
        ],
        palavrao: [
            "Parece que está pesado mesmo. Pode desabafar, sem filtro e sem julgamento. O que aconteceu?",
            "Entendo a raiva. Quer me contar o que levou você a se sentir assim?"
        ],
        caps: "Percebi que você escreveu com muita força. Se estiver com raiva ou aflito(a), tudo bem. Quer respirar um pouco comigo antes de continuar?",
        emoji: "Recebi seu emoji 💜. Quer tentar me contar com palavras? Pode ser bem curtinho.",
        emojiTriste: "Sinto muito que você esteja assim. Quer me contar o que aconteceu? Vamos devagar.",
        repetiu: "Você repetiu a mensagem. Será que não me expressei bem? Pode tentar me contar de outro jeito."
    };

    /* ---------- utilitários ---------- */

    function lev(a, b) {
        const m = a.length, n = b.length;
        const d = Array.from({ length: m + 1 }, (_, i) => [i]);
        for (let j = 1; j <= n; j++) d[0][j] = j;
        for (let i = 1; i <= m; i++) {
            for (let j = 1; j <= n; j++) {
                const c = a[i - 1] === b[j - 1] ? 0 : 1;
                d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
                if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
                    d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); // letras trocadas
                }
            }
        }
        return d[m][n];
    }

    function expandir(n) {
        return n
            .replace(/([a-z])\1{2,}/g, "$1")
            .replace(/[a-z]+/g, function (w) { return GIRIA[w] || w; });
    }

    /* ---------- léxico ampliado e correção melhor ---------- */

    const _construirLexico = construirLexico;

    construirLexico = function () {
        _construirLexico();
        if (!lex.has("__turbo")) {
            EXTRA.forEach(function (w) { lex.add(normalizarTexto(w)); });
            Object.values(GIRIA).forEach(function (v) { v.split(" ").forEach(function (w) { lex.add(w); }); });
            lex.add("__turbo");
            vocab = Array.from(lex).filter(function (w) { return w.length >= 5 && w !== "__turbo"; });
        }
    };

    corrigirDigitacao = function (n) {
        return n.replace(/[a-z]{4,}/g, function (w) {
            if (lex.has(w)) return w;
            const lim = w.length >= 8 ? 2 : 1;
            let melhor = null, menor = 9;
            for (let i = 0; i < vocab.length; i++) {
                const v = vocab[i];
                if (Math.abs(v.length - w.length) > lim) continue;
                const d = lev(w, v);
                if (d <= lim && d < menor) { melhor = v; menor = d; }
            }
            return melhor || w;
        });
    };

    /* ---------- tratamento extra antes da análise normal ---------- */

    function responder(lista, depois) {
        const texto = Array.isArray(lista) ? escolherRespostaDiferente(lista) : lista;
        chipsPendentes = CHIPS_BASE;
        responderComAtraso(texto, depois);
        return true;
    }

    function extras(raw, n) {
        const t = n.replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
        const sensivel = SENSIVEIS.some(function (c) { return categoriasDetectadas.has(c); });
        const cats = detectarCategorias(expandir(t));

        if (/resumo da conversa/.test(t)) return responder("Montei um resumo do que conversamos, com uma mensagem pronta que você pode enviar a alguém de confiança.", mostrarResumo);

        if (!/[a-z0-9]/.test(t)) {
            return responder(/😢|😭|💔|😞|😔|🥺/.test(raw) ? TXT.emojiTriste : TXT.emoji);
        }

        const letras = raw.replace(/[^A-Za-zÀ-ú]/g, "");
        if (letras.length >= 8 && raw === raw.toUpperCase()) {
            chipsPendentes = [["Respirar um pouco", "@respirar"]];
            responderComAtraso(TXT.caps);
            return true;
        }

        const anteriores = historicoIA.filter(function (h) { return h.autor === "usuario"; });
        if (anteriores.length >= 2 && t.length > 3 && normalizarTexto(anteriores[anteriores.length - 2].texto) === n) {
            return responder(TXT.repetiu);
        }

        if (cats.length) return false; // conteúdo emocional real: segue o fluxo normal

        if (/^(teste|testando|alo|tem alguem|ta ai|esta ai|funciona)\b/.test(t)) return responder(TXT.teste);

        if (/\b(burr[ao]|idiota|inutil|lixo|nao serve|robo burro)\b/.test(t)) return responder(TXT.insulto);

        if (/piada|me faz rir/.test(t)) return responder(sensivel ? TXT.zoeiraSerio : TXT.piada);

        if (t.split(" ").length <= 4 && /^(k{2,}\w*|rs+|slk|mds|bruh|lol|tmj|salve|suave|mano|opa|eae|fala ai|boa|top|kk+)$/.test(t.split(" ")[0])) {
            return responder(sensivel ? TXT.zoeiraSerio : TXT.zoeira);
        }

        if (/\b(porra|caralho|merda|droga|pqp|puta que)\b/.test(t)) return responder(TXT.palavrao);

        return false;
    }

    /* ---------- resumo + mensagem pronta ---------- */

    function injetarEstilos() {
        if (document.getElementById("estilos-ia-turbo")) return;
        const e = document.createElement("style");
        e.id = "estilos-ia-turbo";
        e.textContent =
            ".cartao-resumo{display:flex;flex-direction:column;gap:10px;margin:6px 0 12px;padding:16px;background:linear-gradient(135deg,#f5edff,#fff0f7);border:1px solid #e4d4ef;border-radius:16px;font-size:13px;color:#45206d}" +
            ".cartao-resumo blockquote{margin:0;padding:12px;background:#fff;border-left:4px solid #7041b8;border-radius:10px;color:#403548;line-height:1.55}" +
            ".cartao-resumo button{align-self:flex-start;padding:8px 14px;color:#fff;font-weight:600;font-size:12px;background:linear-gradient(135deg,#7041b8,#f34f91);border:0;border-radius:20px}" +
            "html[data-tema=escuro] .cartao-resumo{background:#2c1d3d;border-color:#45305c;color:#dcc6f5}" +
            "html[data-tema=escuro] .cartao-resumo blockquote{background:#2f2040;color:#ece4f3}";
        document.head.appendChild(e);
    }

    function montarMensagem() {
        const lista = Array.from(categoriasDetectadas).map(function (c) { return ROTULOS[c]; }).filter(Boolean);
        const sentimento = lista.length ? lista.slice(0, 3).join(", ") : "meio perdido(a) e precisando de apoio";
        return "Oi, preciso conversar com você sobre algo importante. Ando me sentindo " + sentimento +
            " e queria muito o seu apoio. Você pode me ouvir quando tiver um tempinho? Não precisa resolver nada, só me escutar.";
    }

    function mostrarResumo() {
        if (!mensagensIA) return;
        injetarEstilos();
        const msg = montarMensagem();
        const topicos = Array.from(categoriasDetectadas).map(function (c) { return ROTULOS[c]; }).filter(Boolean);

        const cartao = document.createElement("div");
        cartao.className = "cartao-resumo";

        const titulo = document.createElement("strong");
        titulo.textContent = "Resumo (fica só no seu navegador)";
        const lista = document.createElement("span");
        lista.textContent = topicos.length
            ? "Você mencionou se sentir: " + topicos.join(", ") + "."
            : "Você ainda não mencionou temas específicos, e tudo bem.";
        const citacao = document.createElement("blockquote");
        citacao.textContent = msg;
        const botao = document.createElement("button");
        botao.type = "button";
        botao.textContent = "Copiar mensagem";
        botao.addEventListener("click", function () {
            const ok = function () { botao.textContent = "Copiado! 💜"; };
            try { navigator.clipboard.writeText(msg).then(ok, ok); } catch (e) { ok(); }
        });

        [titulo, lista, citacao, botao].forEach(function (el) { cartao.appendChild(el); });
        mensagensIA.appendChild(cartao);
        rolarMensagens();
    }

    /* ---------- análise principal turbinada ---------- */

    const _analisar = analisarMensagemLocalIA;

    analisarMensagemLocalIA = function (texto) {

        construirLexico();

        const n = normalizarTexto(texto);

        // Risco de vida e perigo: sempre pelo fluxo original, sem brincadeira
        if (RISCO_VIDA.some(function (r) { return r.test(n); })) { _analisar(texto); return; }

        if (extras(texto, n)) return;

        _analisar(expandir(n));

        // Oferece resumo/mensagem pronta depois de algumas trocas
        if (mensagensUsuario >= 5 && categoriasDetectadas.size > 0 && !window.__resumoOfertado) {
            window.__resumoOfertado = true;
            setTimeout(function () { adicionarChips([["Ver resumo da conversa", "Ver resumo da conversa"]]); }, 2600);
        }
    };

    const _reiniciar = reiniciarIA;
    reiniciarIA = function () { window.__resumoOfertado = false; _reiniciar(); };

})();
