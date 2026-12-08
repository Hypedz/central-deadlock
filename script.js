// ========================================
// CENTRAL DEADLOCK - Scripts
// Heróis (estandartes + detalhes), conteúdos clicáveis e perfil
// Os dados dos heróis ficam em heroes-data.js
// ========================================

/* ================= utilidades ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => n.toLocaleString('pt-BR');

const HEROES = (typeof HEROES_DATA !== 'undefined' ? HEROES_DATA : []).map((h, i) => ({ ...h, idx: i }));

/* ================= estatísticas REAIS dos heróis =================
   O arquivo data/hero-stats.js é gerado sozinho por tools/update-stats.py,
   com números reais de partidas (fonte: deadlock-api.com).
   Quando ele existe, o win rate, o pick rate e a tier list deixam de ser
   exemplo e passam a ser os números de verdade. Se o arquivo não existir,
   o site continua funcionando com os valores do heroes-data.js. */
const HERO_STATS = (window.HERO_STATS && window.HERO_STATS.herois) || {};
const STATS_INFO = window.HERO_STATS || {};
const temStatsReais = Object.keys(HERO_STATS).length > 0;

HEROES.forEach(h => {
    const s = HERO_STATS[h.name];
    if (!s) return;
    h.partidas = s.partidas;
    h.kda = s.kda;
    h.posicao = s.posicao;
    h.win = Number(s.win).toFixed(1);
    h.pick = Number(s.pick).toFixed(1);
    if (s.tier) h.tier = s.tier;   // tier list calculada com dados reais
    h.real = true;
});

const PLAYABLE = HEROES.filter(h => !h.soon);
const heroByName = (n) => HEROES.find(h => h.name === n);

function initials(name) {
    return String(name).replace(/&/g, ' ').split(/\s+/)
        .filter(w => w && /[A-Za-zÀ-ÿ]/.test(w[0]))
        .map(w => w[0]).join('').slice(0, 2).toUpperCase();
}
function tierClass(t) { return t === 'S' ? 'acc' : t === 'A' ? 'warn' : ''; }

/* ================= estado ================= */
const store = {
    get(k, def) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
};

let favs = store.get('cdl_favs', []);
let stats = Object.assign({ visited: {}, heroesSeen: [], changed: {}, night: 0 }, store.get('cdl_stats', {}));
if (!Array.isArray(stats.heroesSeen)) stats.heroesSeen = [];
if (!stats.visited || typeof stats.visited !== 'object') stats.visited = {};
if (!stats.changed || typeof stats.changed !== 'object') stats.changed = {};
const saveStats = () => store.set('cdl_stats', stats);

const RANKS = ['Recruta', 'Batedor', 'Veterano', 'Especialista', 'Mestre', 'Lenda'];
const rankName = (n) => RANKS[Math.min(5, Math.floor((n - 1) / 2))];

/* ================= perfil: defines ================= */
const BANNERS = {
    brasa: ['Brasa', ['#ff3b5c', '#7a1230']],
    aurora: ['Aurora', ['#22d3ee', '#8b5cf6']],
    noite: ['Noite', ['#312e81', '#0f172a']],
    floresta: ['Floresta', ['#34d399', '#064e3b']],
    lima: ['Lima', ['#b6f24a', '#2f7a1a']],
    sunset: ['Pôr do sol', ['#fbbf24', '#ec4899']],
    mono: ['Mono', ['#6b7280', '#111827']],
    custom: ['Personalizado', ['#b6f24a', '#2f7a1a']]
};
const PATTERNS = [
    ['none', 'Nenhum'], ['grid', 'Grade'], ['dots', 'Pontos'], ['dotsbig', 'Pontos grandes'],
    ['diag', 'Listras'], ['vstripes', 'Listras verticais'], ['checks', 'Xadrez'], ['diamonds', 'Losangos'],
    ['chevron', 'Zigue-zague'], ['rays', 'Raios'], ['rings', 'Anéis'], ['glow', 'Brilho'], ['noise', 'Granulado']
];
const SHAPES = [['squircle', 'Arredondado'], ['circle', 'Círculo'], ['sharp', 'Quadrado'], ['hex', 'Hexágono'], ['hexflat', 'Hexágono deitado'], ['octagon', 'Octógono'], ['diamond', 'Losango'], ['pentagon', 'Pentágono'], ['triangle', 'Triângulo'], ['shield', 'Escudo'], ['star', 'Estrela'], ['flower', 'Flor']];
const FRAMES = [['none', 'Sem moldura'], ['solid', 'Cor de destaque'], ['neon', 'Neon'], ['gold', 'Dourada'], ['silver', 'Prata'], ['fire', 'Fogo'], ['ice', 'Gelo'], ['blood', 'Sangue'], ['rainbow', 'Arco-íris'], ['double', 'Dupla']];
/* cores das molduras (nome -> degradê + brilho) */
const FRAME_STYLE = {
    solid: { bg: 'var(--lime)' },
    neon: { bg: 'var(--lime)', glow: 'drop-shadow(0 0 10px var(--lime))' },
    gold: { bg: 'linear-gradient(135deg,#f6d36b,#a8741a)' },
    silver: { bg: 'linear-gradient(135deg,#eef2f7,#6b7280)' },
    fire: { bg: 'linear-gradient(135deg,#ffc247,#ff3b1f)', glow: 'drop-shadow(0 0 10px rgba(255,106,31,.9))' },
    ice: { bg: 'linear-gradient(135deg,#bdf3ff,#3b82f6)', glow: 'drop-shadow(0 0 10px rgba(56,189,248,.9))' },
    blood: { bg: 'linear-gradient(135deg,#ff5b5b,#7f1d1d)', glow: 'drop-shadow(0 0 10px rgba(239,68,68,.9))' },
    rainbow: { bg: 'linear-gradient(135deg,#f87171,#fbbf24,#34d399,#22d3ee,#8b5cf6)', glow: 'drop-shadow(0 0 12px rgba(255,255,255,.4))' }
};
const ACCENTS = [['auto', 'Padrão (verde)'], ['#ff3b5c', 'Vermelho'], ['#8b5cf6', 'Roxo'], ['#22d3ee', 'Ciano'], ['#34d399', 'Verde'], ['#fbbf24', 'Âmbar'], ['#ec4899', 'Rosa'], ['#3b82f6', 'Azul']];
const REGIONS = ['Brasil', 'Sudeste', 'Sul', 'Nordeste', 'Centro-Oeste', 'Norte', 'América do Norte', 'Europa', 'Ásia', 'Oceania', 'Outro'];
const TITLES = ['Jogador', 'Casual', 'Competitivo', 'Suporte', 'Tanque', 'Carry', 'Streamer', 'Criador de Conteúdo', 'Mestre', 'Lenda'];
/* cores prontas para o avatar de letras (quando não tem foto) */
const AV_COLORS = [['#b6f24a', '#2f7a1a'], ['#22d3ee', '#0e7490'], ['#8b5cf6', '#4c1d95'], ['#f472b6', '#9d174d'],
    ['#fbbf24', '#b45309'], ['#ef4444', '#7f1d1d'], ['#38bdf8', '#1e3a8a'], ['#34d399', '#065f46'],
    ['#f8fafc', '#475569'], ['#111827', '#64748b']];
const POLY = {
    /* hexágono de verdade: a largura tem que ser 0,866 da altura, senão ele
       fica "achatado" (mais largo do que devia). */
    hex: [[0, -1], [0.866, -0.5], [0.866, 0.5], [0, 1], [-0.866, 0.5], [-0.866, -0.5]],
    diamond: [[0, -1], [1, 0], [0, 1], [-1, 0]],
    shield: [[-1, -0.9], [0, -1], [1, -0.9], [1, 0.1], [0, 1], [-1, 0.1]]
};
POLY.octagon = Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return [Math.sin(a), -Math.cos(a)]; });
POLY.star = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, r = i % 2 ? 0.5 : 1; return [r * Math.sin(a), -r * Math.cos(a)]; });
POLY.pentagon = Array.from({ length: 5 }, (_, i) => { const a = i * 2 * Math.PI / 5; return [Math.sin(a), -Math.cos(a)]; });
POLY.triangle = [[0, -1], [1, 0.92], [-1, 0.92]];
POLY.hexflat = [[-1, 0], [-0.5, -0.866], [0.5, -0.866], [1, 0], [0.5, 0.866], [-0.5, 0.866]];
POLY.flower = Array.from({ length: 34 }, (_, i) => { const a = i * Math.PI / 17; const r = 0.87 + 0.13 * Math.cos(6 * a); return [r * Math.sin(a), -r * Math.cos(a)]; });

const MAX_MAINS = 6;
const SHOWCASE_MAX = 3;
const SHOWCASE_TIPOS = [['hero', 'Herói'], ['build', 'Build'], ['guide', 'Guia'], ['item', 'Item']];
const SAVED_BUILDS_MAX = 5;
const PRESETS_MAX = 3;
const CUSTOM_LINK_ICONS = [
    ['globe', 'Site', 'fa-solid fa-globe'],
    ['link', 'Link', 'fa-solid fa-link'],
    ['github', 'GitHub', 'fa-brands fa-github'],
    ['kofi', 'Ko-fi', 'fa-solid fa-mug-hot'],
    ['video', 'Vídeo', 'fa-solid fa-video'],
    ['star', 'Outro', 'fa-solid fa-star']
];
const TEMA_SISTEMA = (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
const LINK_LABELS = [
    ['discord', 'Discord'], ['twitch', 'Twitch'], ['youtube', 'YouTube'],
    ['x', 'X'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['steam', 'Steam']
];
function linksList(p) {
    return LINK_LABELS.map(([k, n]) => [n, (p.links || {})[k]]).filter(x => x[1]);
}
function normalizarLinkCustom(raw) {
    const base = { label: '', url: '', icon: 'globe' };
    if (!raw || typeof raw !== 'object') return base;
    return {
        label: String(raw.label || '').trim().slice(0, 24),
        url: String(raw.url || '').trim().slice(0, 300),
        icon: CUSTOM_LINK_ICONS.some(([k]) => k === raw.icon) ? raw.icon : 'globe'
    };
}
function urlExternaSegura(url) {
    const s = String(url || '').trim();
    if (!s || !/^https?:\/\//i.test(s)) return '';
    try {
        const u = new URL(s);
        return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : '';
    } catch (e) { return ''; }
}
function customLink(p) {
    const c = normalizarLinkCustom((p.links || {}).custom);
    const url = urlExternaSegura(c.url);
    if (!url) return null;
    let host = '';
    try { host = new URL(url).hostname.replace(/^www\./, ''); } catch (e) { }
    const icone = (CUSTOM_LINK_ICONS.find(([k]) => k === c.icon) || CUSTOM_LINK_ICONS[0])[2];
    return { label: c.label || host || 'Link', url, icon: icone };
}
function linksListTodos(p) {
    const lista = linksList(p);
    const c = customLink(p);
    return c ? [...lista, [c.label, c.url]] : lista;
}

/* Redes sociais viram links clicáveis. Se a pessoa escreveu só o usuário,
   o site monta o endereço público daquela rede. Nunca aceita javascript:,
   data: ou file:. */
const LINK_ICONS = {
    discord: 'fa-brands fa-discord',
    twitch: 'fa-brands fa-twitch',
    youtube: 'fa-brands fa-youtube',
    x: 'fa-brands fa-x-twitter',
    instagram: 'fa-brands fa-instagram',
    tiktok: 'fa-brands fa-tiktok',
    steam: 'fa-brands fa-steam'
};
function linkSocialURL(chave, valor) {
    const v = String(valor || '').trim();
    if (!v) return '';
    if (/^(javascript|data|file):/i.test(v)) return '';
    if (/^https?:\/\//i.test(v)) return v;
    if (/^[\w.-]+\.[a-z]{2,}(?:[/:?#].*)?$/i.test(v)) return 'https://' + v;
    const limpo = v.replace(/^@+/, '');
    if (!limpo) return '';
    if (chave === 'discord') return 'https://discord.com/users/' + encodeURIComponent(limpo);
    if (chave === 'twitch') return 'https://www.twitch.tv/' + encodeURIComponent(limpo);
    if (chave === 'youtube') return 'https://www.youtube.com/@' + encodeURIComponent(limpo);
    if (chave === 'x') return 'https://x.com/' + encodeURIComponent(limpo);
    if (chave === 'instagram') return 'https://www.instagram.com/' + encodeURIComponent(limpo);
    if (chave === 'tiktok') return 'https://www.tiktok.com/@' + encodeURIComponent(limpo);
    if (chave === 'steam') {
        return /^\d+$/.test(limpo)
            ? 'https://steamcommunity.com/profiles/' + limpo
            : 'https://steamcommunity.com/id/' + encodeURIComponent(limpo);
    }
    return '';
}
function socialLinksList(p) {
    return LINK_LABELS.map(([k, n]) => {
        const v = String(((p.links || {})[k] || '')).trim();
        if (!v) return null;
        const url = urlExternaSegura(linkSocialURL(k, v));
        return url ? [n, v, url, LINK_ICONS[k]] : null;
    }).filter(Boolean);
}

/* Selos do perfil. O site é estático (sem contas nem servidor), então os
   selos são cosméticos: a própria pessoa escolhe quais quer mostrar. Eles
   ficam salvos neste navegador e viajam no link compartilhado. */
const BADGES = [
    { id: 'dono', nome: 'Dono', icon: 'fa-crown', cor: '#f5c542', desc: 'Criador e responsável pelo site' },
    { id: 'admin', nome: 'Administrador', icon: 'fa-shield-halved', cor: '#ff6b6b', desc: 'Ajuda a administrar o site e a comunidade' },
    { id: 'moderador', nome: 'Moderador', icon: 'fa-gavel', cor: '#5aa9ff', desc: 'Cuida da comunidade e dos conteúdos' },
    { id: 'verificado', nome: 'Verificado', icon: 'fa-circle-check', cor: '#1d9bf0', desc: 'Selo de perfil verificado' },
    { id: 'apoiador', nome: 'Apoiador', icon: 'fa-heart', cor: '#ff8ab3', desc: 'Apoia o projeto' },
    { id: 'dev', nome: 'Desenvolvedor', icon: 'fa-code', cor: '#b388ff', desc: 'Contribui com o código do site' },
    { id: 'tradutor', nome: 'Tradutor', icon: 'fa-language', cor: '#4dd0a7', desc: 'Ajuda nas traduções para português' },
    { id: 'criador', nome: 'Criador de conteúdo', icon: 'fa-video', cor: '#ffa94d', desc: 'Cria vídeos, streams ou guias' },
    { id: 'beta', nome: 'Beta tester', icon: 'fa-flask', cor: '#b6f24a', desc: 'Testa novidades antes de todo mundo' },
    { id: 'veterano', nome: 'Veterano', icon: 'fa-medal', cor: '#d4a373', desc: 'Está desde as primeiras versões' }
];
function badgePorId(id) { return BADGES.find(b => b.id === id) || null; }
function badgesNormalizados(lista) {
    if (!Array.isArray(lista)) return [];
    const vistos = new Set();
    return lista.map(x => String(x || '')).filter(id => {
        if (!id || vistos.has(id) || !badgePorId(id)) return false;
        vistos.add(id);
        return true;
    });
}
function badgesVisiveis(p, respeitarPrivacidade = true) {
    const ids = badgesNormalizados(p && p.badges);
    if (respeitarPrivacidade && !privacidade(p).badges) return [];
    return ids.map(badgePorId).filter(Boolean);
}
function badgeStyle(b) {
    return `--badge:${b.cor};--badge-soft:${b.cor}22;--badge-line:${b.cor}66`;
}
function badgesHTML(p, respeitarPrivacidade = true) {
    // o selo "Verificado" vira o check ao lado do nome (verificadoHTML)
    const lista = badgesVisiveis(p, respeitarPrivacidade).filter(b => b.id !== 'verificado');
    if (!lista.length) return '';
    return `<span class="pbadges">${lista.map(b =>
        `<span class="pbadge" style="${badgeStyle(b)}" data-nome="${esc(b.nome)}" data-desc="${esc(b.desc)}" data-icon="${b.icon}" data-cor="${b.cor}" aria-label="${esc(b.nome)}: ${esc(b.desc)}"><i class="fa-solid ${b.icon}"></i><span class="pbadge-nome">${esc(b.nome)}</span></span>`).join('')}</span>`;
}
function badgesTexto(p, respeitarPrivacidade = true) {
    return badgesVisiveis(p, respeitarPrivacidade).map(b => b.nome).join(', ');
}
function perfilVerificado(p, respeitarPrivacidade = true) {
    return badgesVisiveis(p, respeitarPrivacidade).some(b => b.id === 'verificado');
}
function verificadoHTML(p, respeitarPrivacidade = true) {
    if (!perfilVerificado(p, respeitarPrivacidade)) return '';
    return '<span class="pverified" title="Selo cosmético escolhido pelo usuário — o site não verifica identidade" aria-label="Perfil verificado"><i class="fa-solid fa-circle-check"></i></span>';
}

/* tooltip rico dos selos (ícone + descrição) */
let badgeTipEl = null;
function ensureBadgeTip() {
    if (badgeTipEl) return badgeTipEl;
    badgeTipEl = document.createElement('div');
    badgeTipEl.className = 'badge-tip';
    badgeTipEl.innerHTML = '<div class="bt-row"><i></i><div><div class="bt-nome"></div><div class="bt-desc"></div></div></div>';
    document.body.appendChild(badgeTipEl);
    return badgeTipEl;
}
function showBadgeTip(el) {
    const tip = ensureBadgeTip();
    const icon = tip.querySelector('i');
    const nome = tip.querySelector('.bt-nome');
    const desc = tip.querySelector('.bt-desc');
    icon.style.background = el.dataset.cor + '22';
    icon.style.color = el.dataset.cor;
    icon.className = 'fa-solid ' + el.dataset.icon;
    nome.textContent = el.dataset.nome;
    desc.textContent = el.dataset.desc;
    tip.style.borderColor = el.dataset.cor;
    const r = el.getBoundingClientRect();
    tip.style.left = Math.round(r.left + r.width / 2) + 'px';
    tip.style.top = Math.round(r.top - 8) + 'px';
    tip.classList.add('show');
}
function hideBadgeTip() {
    if (badgeTipEl) badgeTipEl.classList.remove('show');
}
document.addEventListener('mouseover', e => {
    const b = e.target.closest('.pbadge');
    if (b) showBadgeTip(b);
});
document.addEventListener('mouseout', e => {
    const b = e.target.closest('.pbadge');
    if (b && !b.contains(e.relatedTarget)) hideBadgeTip();
});
document.addEventListener('focusin', e => {
    const b = e.target.closest('.pbadge');
    if (b) showBadgeTip(b);
});
document.addEventListener('focusout', e => {
    const b = e.target.closest('.pbadge');
    if (b && !b.contains(e.relatedTarget)) hideBadgeTip();
});

const PROFILE_DEF = {
    id: 'CDL-' + Math.floor(1000 + Math.random() * 9000),
    nick: '', pronouns: '', status: '', bio: '', title: 'Jogador', region: 'Brasil',
    badges: [],
    mains: [], links: {
        discord: '', twitch: '', youtube: '', x: '', instagram: '', tiktok: '', steam: '',
        custom: { label: '', url: '', icon: 'globe' }
    },
    showcase: [],
    savedBuilds: [],
    presets: [],
    privacy: { level: true, activity: true, achievements: true, links: true, badges: true },
    cardShowcase: true,
    lfg: false, avail: '',
    banner: 'lima', bc1: '#b6f24a', bc2: '#2f7a1a', pattern: 'none', bannerImg: '',
    accent: 'auto',
    /* aparência do site (aba "Site") */
    fundo: 'padrao', fundoHeroi: '', fundoCor: '#141419', menuOculto: [],
    cards: { formato: 'pen', papel: true, tier: false, win: false, pick: false, partidas: false, kda: false, diff: false, tamanho: 'padrao' },
    av: { img: '', shape: 'squircle', frame: 'none', zoom: 1, px: 50, py: 50, c1: '', c2: '' },
    theme: TEMA_SISTEMA, lang: 'pt-BR', compact: false, texto: 'padrao'
};

function privacidade(p) {
    return { ...PROFILE_DEF.privacy, ...((p && p.privacy) || {}) };
}
function nivelCompartilhadoDe(p) {
    const n = p && p.nivelCompartilhado;
    if (!n || typeof n !== 'object') return null;
    const nivel = Math.floor(Number(n.n));
    if (!Number.isFinite(nivel) || nivel < 1) return null;
    return { n: nivel, xp: Math.max(0, Math.floor(Number(n.xp) || 0)) };
}
function savedBuildsNormalizado(lista) {
    if (!Array.isArray(lista)) return [];
    const vistos = new Set();
    return lista.map(x => String(x || '')).filter(id => {
        if (!id || vistos.has(id) || !BUILDS.some(a => a.id === id)) return false;
        vistos.add(id);
        return true;
    }).slice(0, SAVED_BUILDS_MAX);
}
function savedBuildsList(p) {
    return savedBuildsNormalizado(p && p.savedBuilds)
        .map(id => BUILDS.find(a => a.id === id))
        .filter(Boolean);
}
function buildHeroName(a) {
    if (!a) return '';
    return String(a.title || '').split(' — ')[0].trim() || String(a.img || '').replace(/\.[^.]+$/, '');
}
function buildHeroOptionsHTML() {
    const nomes = [...new Set(BUILDS.map(buildHeroName).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));
    return '<option value="">Todos os heróis</option>' + nomes.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('');
}
function savedBuildOptionsHTML(heroi = '') {
    return BUILDS.filter(a => !heroi || buildHeroName(a) === heroi)
        .map(a => `<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('');
}
function buildShareURL(id) {
    return location.href.split('#')[0] + '#build=' + encodeURIComponent(id);
}
async function copiarBuildPNG(id) {
    const build = BUILDS.find(a => a.id === id);
    if (!build) { showToast('Build não encontrada.', 'error'); return; }
    try {
        const canvas = await desenharBuildPNG(build);
        const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            showToast('Build copiada como imagem!');
        } catch (clipErr) {
            // fallback: download do arquivo (funciona em HTTP)
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `build-${build.id}.png`;
            a.click();
            URL.revokeObjectURL(url);
            showToast('Build salva como imagem (download)!');
        }
    } catch (e) {
        console.error('Falha ao copiar build como PNG:', e);
        showToast('Não foi possível gerar a imagem. Tente baixar o cartão.', 'error');
    }
}
function ajustarFundoCanvas(hex, tema) {
    const rgb = hexParaRgb(hex);
    const escuro = tema !== 'light';
    const alvo = escuro ? [0, 0, 0] : [255, 255, 255];
    for (let i = 0; i < 24; i++) {
        const l = luminanciaRgb(rgb);
        if (escuro ? l <= 0.045 : l >= 0.86) break;
        rgb[0] += (alvo[0] - rgb[0]) * 0.1;
        rgb[1] += (alvo[1] - rgb[1]) * 0.1;
        rgb[2] += (alvo[2] - rgb[2]) * 0.1;
    }
    return `rgb(${Math.round(rgb[0])},${Math.round(rgb[1])},${Math.round(rgb[2])})`;
}
async function desenharBuildPNG(build) {
    const W = 1080, H = 1080;
    const font = 'Inter, "Segoe UI", system-ui, sans-serif';
    const acento = (profile.accent && profile.accent !== 'auto') ? profile.accent : '#b6f24a';
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0e1013'; ctx.fillRect(0, 0, W, H);
    // fundo com gradiente da cor de destaque
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, ajustarFundoCanvas(acento, false));
    g.addColorStop(1, '#0e1013');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // pattern
    drawPattern(ctx, profile.pattern || 'none', 0, 0, W, H);
    // título do site
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.font = `600 28px ${font}`;
    ctx.fillText('CENTRAL DEADLOCK', W / 2, 80);
    // herói
    ctx.fillStyle = '#fff'; ctx.font = `800 52px ${font}`;
    ctx.fillText(build.title, W / 2, 150);
    // role/tier
    ctx.fillStyle = acento; ctx.font = `600 22px ${font}`;
    ctx.fillText(`${build.role || 'Build'} · ${build.tier || 'S'}`, W / 2, 200);
    // imagem do herói
    const img = await loadImg(`assets/heroes/${build.img}`);
    if (img) {
        const size = 420;
        const x = (W - size) / 2, y = 230;
        ctx.save();
        roundRectPath(ctx, x, y, size, size, 24);
        ctx.clip();
        ctx.drawImage(img, x, y, size, size);
        ctx.restore();
        // overlay sutil
        ctx.fillStyle = 'rgba(14,16,19,.15)';
        roundRectPath(ctx, x, y, size, size, 24);
        ctx.fill();
    }
    // itens da build
    const items = (build.items || []).slice(0, 12);
    if (items.length && window.GAME_DATA?.itens) {
        const slot = 100, gap = 20;
        const totalW = items.length * slot + (items.length - 1) * gap;
        let startX = (W - totalW) / 2;
        const startY = 700;
        ctx.font = `700 16px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (const itemId of items) {
            const itemData = window.GAME_DATA.itens[String(itemId)];
            if (!itemData) continue;
            const x = startX + items.indexOf(itemId) * (slot + gap);
            // slot
            ctx.fillStyle = 'rgba(14,16,19,.7)';
            roundRectPath(ctx, x, startY, slot, slot, 14); ctx.fill();
            ctx.strokeStyle = acento; ctx.lineWidth = 2; ctx.stroke();
            // ícone do item
            const icon = await loadImg(itemData.i);
            if (icon) ctx.drawImage(icon, x + 12, startY + 12, slot - 24, slot - 24);
            // nome do item
            ctx.fillStyle = '#fff';
            ctx.fillText(cortarTexto(ctx, itemData.n, slot - 10), x + slot / 2, startY + slot + 6);
        }
    }
    // rodapé
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.font = `500 16px ${font}`;
    ctx.fillText('central-deadlock', W / 2, H - 40);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.font = `600 14px ${font}`;
    ctx.fillText(siteLabel(), W / 2, H - 20);
    return c;
}
function presetsNormalizados(lista) {
    if (!Array.isArray(lista)) return [];
    const saida = lista.filter(x => x && typeof x === 'object').map((x, i) => {
        const av = x.av && typeof x.av === 'object' ? x.av : {};
        return {
            id: String(x.id || 'preset-' + i),
            name: String(x.name || 'Visual ' + (i + 1)).trim().slice(0, 20) || 'Visual ' + (i + 1),
            banner: BANNERS[x.banner] ? x.banner : 'lima',
            bc1: /^#[0-9a-f]{6}$/i.test(x.bc1 || '') ? x.bc1 : '#b6f24a',
            bc2: /^#[0-9a-f]{6}$/i.test(x.bc2 || '') ? x.bc2 : '#2f7a1a',
            pattern: PATTERNS.some(([k]) => k === x.pattern) ? x.pattern : 'none',
            bannerImg: typeof x.bannerImg === 'string' ? x.bannerImg : '',
            accent: x.accent === 'auto' || /^#[0-9a-f]{6}$/i.test(x.accent || '') ? x.accent : 'auto',
            padrao: !!x.padrao,
            av: {
                shape: SHAPES.some(([k]) => k === av.shape) ? av.shape : 'squircle',
                frame: FRAMES.some(([k]) => k === av.frame) ? av.frame : 'none',
                c1: typeof av.c1 === 'string' ? av.c1 : '',
                c2: typeof av.c2 === 'string' ? av.c2 : ''
            }
        };
    }).slice(0, PRESETS_MAX);
    let temPadrao = false;
    saida.forEach(pr => {
        if (pr.padrao && !temPadrao) temPadrao = true;
        else if (pr.padrao) pr.padrao = false;
    });
    return saida;
}
function presetAtual(nome, padrao = false) {
    return {
        id: 'pr' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        name: String(nome || 'Visual').trim().slice(0, 20) || 'Visual',
        banner: profile.banner,
        bc1: profile.bc1,
        bc2: profile.bc2,
        pattern: profile.pattern,
        bannerImg: profile.bannerImg || '',
        accent: profile.accent,
        padrao: !!padrao,
        av: {
            shape: profile.av.shape,
            frame: profile.av.frame,
            c1: profile.av.c1 || '',
            c2: profile.av.c2 || ''
        }
    };
}
function aplicarPreset(pr) {
    if (!pr) return;
    profile.banner = pr.banner;
    profile.bc1 = pr.bc1;
    profile.bc2 = pr.bc2;
    profile.pattern = pr.pattern;
    profile.bannerImg = pr.bannerImg;
    profile.accent = pr.accent;
    profile.av = { ...profile.av, shape: pr.av.shape, frame: pr.av.frame, c1: pr.av.c1, c2: pr.av.c2 };
    ['banner', 'pattern', 'shape', 'frame', 'accent'].forEach(touch);
    commit();
    showToast('Preset aplicado!');
}
function nomeBanner(k) { return (BANNERS[k] && BANNERS[k][0]) || 'Lima'; }
function nomePattern(k) { const x = PATTERNS.find(([v]) => v === k); return x ? x[1] : 'Nenhum'; }
function nomeShape(k) { const x = SHAPES.find(([v]) => v === k); return x ? x[1] : 'Arredondado'; }
function nomeFrame(k) { const x = FRAMES.find(([v]) => v === k); return x ? x[1] : 'Sem moldura'; }
function presetListHTML(p) {
    const lista = presetsNormalizados(p.presets);
    if (!lista.length) return '<p class="field-note">Nenhum preset salvo ainda.</p>';
    return `<div class="preset-list">${lista.map(pr =>
        `<div class="preset-item${pr.padrao ? ' is-default' : ''}">
            <span class="preset-swatch preset-thumb" style="${bannerStyle(pr)}" aria-hidden="true"></span>
            <div class="preset-info">
                <b>${esc(pr.name)} ${pr.padrao ? '<span class="preset-badge">Padrão</span>' : ''}</b>
                <small>${esc(nomeBanner(pr.banner))} · ${esc(nomePattern(pr.pattern))} · ${esc(nomeFrame(pr.av.frame))}</small>
            </div>
            <div class="preset-actions">
                <button type="button" class="btn btn-dark btn-sm" data-act="preset-apply" data-id="${esc(pr.id)}" title="Aplicar este visual"><i class="fa-solid fa-wand-magic-sparkles"></i> Aplicar</button>
                <button type="button" class="preset-icon${pr.padrao ? ' on' : ''}" data-act="preset-default" data-id="${esc(pr.id)}" aria-label="${pr.padrao ? 'Desmarcar preset padrão' : 'Marcar como preset padrão'}" title="${pr.padrao ? 'Desmarcar padrão' : 'Marcar como padrão'}"><i class="fa-solid fa-star"></i></button>
                <button type="button" class="preset-icon" data-act="preset-rename" data-id="${esc(pr.id)}" aria-label="Renomear preset" title="Renomear"><i class="fa-solid fa-pen"></i></button>
                <button type="button" class="preset-icon" data-act="preset-duplicate" data-id="${esc(pr.id)}" aria-label="Duplicar preset" title="Duplicar"><i class="fa-solid fa-clone"></i></button>
                <button type="button" class="preset-del" data-act="preset-remove" data-id="${esc(pr.id)}" aria-label="Remover preset" title="Remover"><i class="fa-solid fa-xmark"></i></button>
            </div>
        </div>`).join('')}</div>`;
}
function normalizarPerfilCompartilhado(raw) {
    return Object.assign({}, PROFILE_DEF, raw, {
        links: { ...PROFILE_DEF.links, ...(raw.links || {}), custom: normalizarLinkCustom((raw.links || {}).custom) },
        av: { ...PROFILE_DEF.av, ...(raw.av || {}) },
        cards: { ...PROFILE_DEF.cards, ...(raw.cards || {}) },
        privacy: privacidade(raw),
        nivelCompartilhado: nivelCompartilhadoDe(raw),
        badges: badgesNormalizados(raw.badges),
        menuOculto: Array.isArray(raw.menuOculto) ? raw.menuOculto.filter(x => typeof x === 'string') : [],
        mains: Array.isArray(raw.mains) ? raw.mains.filter(n => heroByName(n)).slice(0, MAX_MAINS) : [],
        showcase: showcaseNormalizado(raw.showcase),
        savedBuilds: Array.isArray(raw.savedBuilds)
            ? raw.savedBuilds.filter(x => typeof x === 'string').slice(0, SAVED_BUILDS_MAX)
            : [],
        presets: presetsNormalizados(raw.presets),
        cardShowcase: raw.cardShowcase !== false
    });
}
function perfilDoLinkCompartilhado(valor) {
    const raw = String(valor || '').trim();
    if (!raw) return null;
    let hash = raw;
    try { const u = new URL(raw); hash = u.hash || ''; } catch (e) { }
    if (!/^#share=/.test(hash)) {
        const m = raw.match(/#share=(.+)$/);
        if (!m) return null;
        hash = '#share=' + m[1];
    }
    const m = hash.match(/^#share=(.+)$/);
    if (!m) return null;
    try {
        const p = decShare(m[1]);
        return p && typeof p === 'object' ? normalizarPerfilCompartilhado(p) : null;
    } catch (e) { return null; }
}
function compararPerfisHTML(p, indice = 0) {
    const meu = profile;
    const nomeDele = p.nick || 'Amigo';
    const meusMains = meu.mains.map(heroByName).filter(Boolean);
    const mainsDele = p.mains.map(heroByName).filter(Boolean);
    const chavesMe = new Set(meusMains.map(h => h.name));
    const chavesDele = new Set(mainsDele.map(h => h.name));
    const comuns = meusMains.filter(h => chavesDele.has(h.name));
    const soMeus = meusMains.filter(h => !chavesDele.has(h.name));
    const soDele = mainsDele.filter(h => !chavesMe.has(h.name));
    const heroTag = h => `<span class="compare-hero"><img src="assets/heroes/${esc(h.file)}" alt="" loading="lazy">${esc(h.name)}</span>`;
    const listaHerois = lista => lista.length ? `<div class="compare-heroes">${lista.map(heroTag).join('')}</div>` : '<span class="muted-txt">Nenhum</span>';
    const destaquesMe = showcaseTexto(meu) || 'Nenhum';
    const destaquesDele = showcaseTexto(p) || 'Nenhum';
    const buildsMe = savedBuildsList(meu).map(a => a.title).join(' · ') || 'Nenhuma';
    const buildsDele = savedBuildsList(p).map(a => a.title).join(' · ') || 'Nenhuma';
    const privMe = privacidade(meu), privDele = privacidade(p);
    const linksMe = privMe.links ? socialLinksList(meu).length + ' rede(s)' : 'Oculto';
    const linksDele = privDele.links ? socialLinksList(p).length + ' rede(s)' : 'Oculto';
    const selosMe = privMe.badges ? (badgesTexto(meu) || 'Nenhum') : 'Oculto';
    const selosDele = privDele.badges ? (badgesTexto(p) || 'Nenhum') : 'Oculto';
    const cor = v => v === 'auto' ? 'Verde padrão' : v;
    const linhas = [
        ['Selos', selosMe, selosDele],
        ['Banner', nomeBanner(meu.banner), nomeBanner(p.banner)],
        ['Padrão', nomePattern(meu.pattern), nomePattern(p.pattern)],
        ['Destaque', cor(meu.accent), cor(p.accent)],
        ['Avatar', nomeShape(meu.av.shape), nomeShape(p.av.shape)],
        ['Moldura', nomeFrame(meu.av.frame), nomeFrame(p.av.frame)],
        ['Redes', linksMe, linksDele]
    ];
    return `<div class="compare-box">
        <div class="compare-title"><span>Você${verificadoHTML(meu)}</span><b>vs</b><span>${esc(nomeDele)}${verificadoHTML(p)}</span></div>
        <div class="compare-grid">
            <section><h3>Mains em comum (${comuns.length})</h3>${listaHerois(comuns)}</section>
            <section><h3>Só você</h3>${listaHerois(soMeus)}</section>
            <section><h3>Só ${esc(nomeDele)}</h3>${listaHerois(soDele)}</section>
            <section><h3>Destaques</h3><p><b>Você:</b> ${esc(destaquesMe)}</p><p><b>${esc(nomeDele)}:</b> ${esc(destaquesDele)}</p></section>
            <section><h3>Builds salvas</h3><p><b>Você:</b> ${esc(buildsMe)}</p><p><b>${esc(nomeDele)}:</b> ${esc(buildsDele)}</p></section>
            <section><h3>Estilo</h3><table class="compare-table"><thead><tr><th></th><th>Você</th><th>${esc(nomeDele)}</th></tr></thead><tbody>${linhas.map(([n, a, b]) => `<tr><th>${esc(n)}</th><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table></section>
        </div>
        <div class="compare-actions">
            <button type="button" class="btn btn-dark btn-sm" data-act="compare-card" data-index="${indice}"><i class="fa-solid fa-id-card"></i> Ver cartão de ${esc(nomeDele)}</button>
            <button type="button" class="btn btn-dark btn-sm" data-act="compare-download" data-index="${indice}"><i class="fa-solid fa-download"></i> Baixar cartão</button>
        </div>
    </div>`;
}
function comparacaoTexto(p) {
    const meu = profile, nomeDele = p.nick || 'Amigo';
    const meusMains = meu.mains.map(heroByName).filter(Boolean);
    const mainsDele = p.mains.map(heroByName).filter(Boolean);
    const chavesMe = new Set(meusMains.map(h => h.name));
    const chavesDele = new Set(mainsDele.map(h => h.name));
    const nomes = lista => lista.length ? lista.map(h => h.name).join(', ') : 'Nenhum';
    const comuns = meusMains.filter(h => chavesDele.has(h.name));
    const soMeus = meusMains.filter(h => !chavesDele.has(h.name));
    const soDele = mainsDele.filter(h => !chavesMe.has(h.name));
    const privMe = privacidade(meu), privDele = privacidade(p);
    const cor = v => v === 'auto' ? 'Verde padrão' : v;
    return [
        `Comparação — Você vs ${nomeDele} — Central Deadlock`,
        `Mains em comum (${comuns.length}): ${nomes(comuns)}`,
        `Só você: ${nomes(soMeus)}`,
        `Só ${nomeDele}: ${nomes(soDele)}`,
        `Selos — Você: ${privMe.badges ? (badgesTexto(meu) || 'Nenhum') : 'Oculto'} | ${nomeDele}: ${privDele.badges ? (badgesTexto(p) || 'Nenhum') : 'Oculto'}`,
        `Destaques — Você: ${showcaseTexto(meu) || 'Nenhum'} | ${nomeDele}: ${showcaseTexto(p) || 'Nenhum'}`,
        `Builds salvas — Você: ${savedBuildsList(meu).map(a => a.title).join(' · ') || 'Nenhuma'} | ${nomeDele}: ${savedBuildsList(p).map(a => a.title).join(' · ') || 'Nenhuma'}`,
        `Estilo — Banner: ${nomeBanner(meu.banner)} / ${nomeBanner(p.banner)}; Padrão: ${nomePattern(meu.pattern)} / ${nomePattern(p.pattern)}; Destaque: ${cor(meu.accent)} / ${cor(p.accent)}; Avatar: ${nomeShape(meu.av.shape)} / ${nomeShape(p.av.shape)}; Moldura: ${nomeFrame(meu.av.frame)} / ${nomeFrame(p.av.frame)}`,
        `Redes — Você: ${privMe.links ? socialLinksList(meu).length + ' rede(s)' : 'Oculto'} | ${nomeDele}: ${privDele.links ? socialLinksList(p).length + ' rede(s)' : 'Oculto'}`
    ].join('\n');
}
function abrirCartaoComparado(indice = 0) {
    const p = (perfisComparados[indice] || perfilComparado);
    if (!p) return;
    const box = $('#shareModalBox');
    if (!box) return;
    box.innerHTML = `<button type="button" class="modal-close" data-close="shareModal" aria-label="Fechar">&times;</button>
        <div class="modal-head"><h2>Cartão de ${esc(p.nick || 'amigo')}</h2><p>Este cartão veio do link compartilhado.</p></div>
        <div style="max-width:380px;margin:10px auto 0">${profileCardHTML(p)}</div>
        <div class="modal-foot"><button type="button" class="btn btn-lime" data-close="shareModal">Fechar</button></div>`;
    openOverlay($('#shareModal'));
}
async function copiarComparacao() {
    if (!perfisComparados.length) return;
    const texto = perfisComparados.map(comparacaoTexto).join('\n\n');
    try {
        await navigator.clipboard.writeText(texto);
        showToast('Comparação copiada!');
    } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = texto;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); showToast('Comparação copiada!'); } catch (e) { showToast('Não foi possível copiar automaticamente.', 'error'); }
        document.body.removeChild(ta);
    }
}
let profile = (() => {
    const raw = store.get('cdl_profile', null);
    if (!raw || typeof raw !== 'object') return {
        ...PROFILE_DEF,
        av: { ...PROFILE_DEF.av },
        cards: { ...PROFILE_DEF.cards },
        links: { ...PROFILE_DEF.links, custom: normalizarLinkCustom() },
        privacy: { ...PROFILE_DEF.privacy },
        nivelCompartilhado: null,
        showcase: [],
        savedBuilds: [],
        presets: []
    };
    return {
        ...PROFILE_DEF, ...raw,
        links: { ...PROFILE_DEF.links, ...(raw.links || {}), custom: normalizarLinkCustom((raw.links || {}).custom) },
        av: { ...PROFILE_DEF.av, ...(raw.av || {}) },
        cards: { ...PROFILE_DEF.cards, ...(raw.cards || {}) },
        privacy: privacidade(raw),
        nivelCompartilhado: null,
        badges: badgesNormalizados(raw.badges),
        menuOculto: Array.isArray(raw.menuOculto) ? raw.menuOculto.filter(x => typeof x === 'string') : [],
        mains: Array.isArray(raw.mains) ? raw.mains.filter(n => heroByName(n)).slice(0, MAX_MAINS) : [],
        showcase: Array.isArray(raw.showcase)
            ? raw.showcase.filter(x => x && typeof x === 'object' && x.type && x.id).slice(0, SHOWCASE_MAX)
            : [],
        savedBuilds: Array.isArray(raw.savedBuilds) ? raw.savedBuilds.filter(x => typeof x === 'string').slice(0, SAVED_BUILDS_MAX) : [],
        presets: presetsNormalizados(raw.presets),
        cardShowcase: raw.cardShowcase !== false
    };
})();
const saveProfile = () => store.set('cdl_profile', profile);

/* o botão de tema (tema.js) troca a cor por fora do perfil; aqui a gente
   acompanha para o perfil não salvar a cor antiga depois */
document.addEventListener('cdl-tema', (e) => {
    const tema = e.detail && e.detail.tema;
    if (!tema) return;
    profile.theme = tema;
    const sel = document.querySelector('select[data-f="theme"]');
    if (sel) sel.value = tema;
});

const ACH = [
    { n: 'Novato', d: 'Escolha um apelido para o perfil.', p: () => profile.nick ? 1 : 0, max: 1 },
    { n: 'Explorador', d: 'Visite 8 páginas diferentes.', p: () => Object.keys(stats.visited).length, max: 8 },
    { n: 'Conhecedor', d: 'Abra a página de 10 heróis.', p: () => stats.heroesSeen.length, max: 10 },
    { n: 'Completista', d: 'Abra a página de todos os heróis lançados.', p: () => stats.heroesSeen.filter(n => !HEROES_SOON.includes(n)).length, max: PLAYABLE.length },
    { n: 'Colecionador', d: 'Favorite 5 heróis.', p: () => favs.length, max: 5 },
    { n: 'Personalizador', d: 'Personalize 6 itens do perfil.', p: () => Object.keys(stats.changed).length, max: 6 },
    { n: 'Coruja', d: 'Use o site de madrugada (0h às 5h).', p: () => stats.night, max: 1 },
    { n: 'Lenda', d: 'Chegue ao nível 5.', p: () => level().n, max: 5 }
];
/* ícone de cada conquista (Font Awesome) */
const ACH_ICON = ['fa-id-badge', 'fa-compass', 'fa-graduation-cap', 'fa-trophy', 'fa-star', 'fa-palette', 'fa-moon', 'fa-crown'];

function level() {
    const xp = Object.keys(stats.visited).length * 8
        + Math.min(stats.heroesSeen.length, HEROES.length) * 3
        + favs.length * 6
        + Object.keys(stats.changed).length * 4
        + (profile.nick ? 30 : 0);
    return { xp, n: Math.floor(xp / 100) + 1, cur: xp % 100, next: 100 };
}
function touch(key) { if (key && !stats.changed[key]) { stats.changed[key] = 1; saveStats(); } }

/* ================= conteúdo (notícias / guias / partidas) ================= */
/* As notícias de verdade vêm do data/steam-news.js (oficiais, traduzidas).
   A lista NEWS abaixo é só o plano B: ela aparece se, por algum motivo, o
   robô do GitHub ainda não tiver buscado nenhuma notícia. Nada de conteúdo
   inventado aparece na tela quando as notícias reais existem. */
const NEWS = [
    {
        id: 'n1', cat: 'Atualização', title: 'Patch Notes: balanceamento de heróis e itens', img: 'Shiv.png', date: '15 out 2026',
        desc: 'Veja o que mudou nos heróis mais usados do momento.',
        body: ['Ajustes de dano, tempos de recarga e custo de almas chegaram com esta atualização.', 'Confira abaixo os principais pontos e como eles mudam o seu jeito de jogar.']
    },
    {
        id: 'n2', cat: 'Guia', title: 'Como subir de ranque rapidamente', img: 'Ivy.png', date: '13 out 2026',
        desc: 'Dicas práticas para iniciantes evoluírem mais rápido.',
        body: ['Movimentação, farm e escolha de heróis são a base para subir de ranque.', 'Neste guia reunimos os erros mais comuns e como evitá-los.']
    },
    {
        id: 'n3', cat: 'Competitivo', title: 'Primeiro torneio brasileiro confirmado', img: 'Abrams.png', date: '10 out 2026',
        desc: 'Equipes já se preparam para a estreia oficial.',
        body: ['As principais organizações do país já iniciaram os treinos para o torneio.', 'A fase de inscrições deve abrir nas próximas semanas.']
    },
    {
        id: 'n4', cat: 'Herói', title: 'Novo herói chega ao jogo', img: 'Pocket.png', date: '08 out 2026',
        desc: 'Conheça as habilidades e o papel do recém-chegado.',
        body: ['O elenco cresceu de novo! Veja as habilidades, o papel e as primeiras impressões do novo herói.', 'Abra a aba Heróis para ver a ficha completa.']
    }
];
/* Guias: o guia de CADA herói (43) é montado sozinho, com os números reais
   das partidas, pelo script tools/gerar-guias.py — ele escreve data/guias.js.
   Se esse arquivo não carregar por algum motivo, o site mostra os 3 guias de
   exemplo abaixo, só para a aba nunca ficar vazia. */
const GUIA_EXEMPLO = [
    {
        id: 'g1', cat: 'Guia', title: 'McGinnis - Guia Completo', img: 'McGinnis.png', date: '12 out 2026',
        desc: 'Build, habilidades e dicas de lane para dominar com a atiradora.',
        body: ['McGinnis domina o espaço com torres e barreiras. Posicione-se atrás do time e use as construções para controlar as entradas.', 'Nos primeiros minutos, foque em farm seguro e monte itens de vitalidade antes de partir para o dano.']
    },
    {
        id: 'g2', cat: 'Guia', title: 'Seven - Estratégia Elétrica', img: 'Seven.png', date: '11 out 2026',
        desc: 'Melhores itens, habilidades e combos para o herói elétrico.',
        body: ['Seven brilha nas lutas de equipe com dano em área. Guarde a suprema para o momento certo: quando os inimigos estiverem agrupados.', 'Itens de espírito potencializam o dano elétrico e reduzem a recarga.']
    },
    {
        id: 'g3', cat: 'Guia', title: 'Kelvin - Suporte de Gelo', img: 'Kelvin.png', date: '09 out 2026',
        desc: 'Como proteger o time e controlar as lutas com o Kelvin.',
        body: ['Kelvin é o apoio que mantém o time vivo. Use o escudo de gelo para salvar aliados em apuros e a cura para sustentar as lutas longas.', 'Fique sempre atrás da linha de frente e acompanhe o minimapa para chegar a tempo.']
    }
];
const GUIDES = (window.GUIAS && window.GUIAS.lista && window.GUIAS.lista.length) ? window.GUIAS.lista : GUIA_EXEMPLO;

/* Os torneios de esports não têm nada escrito à mão aqui dentro: eles vêm do
   arquivo gerado data/esports.js, com os torneios e resultados REAIS (Liquipedia). */

/* Builds sugeridas por função (exemplo escrito à mão) */
const BUILD_EXEMPLO = [
    {
        id: 'bd1', cat: 'Build', title: 'Tanque — linha de frente', img: 'Abrams.png', date: '15 out 2026',
        desc: 'Itens para aguentar pancada e abrir as lutas.',
        items: [['Pele Resistente', 500], ['Fôlego Extra', 500], ['Bateria de Vida', 1250], ['Escudo Pulsante', 3000], ['Colosso', 6200]],
        body: ['Compre itens de vitalidade primeiro para sobreviver aos primeiros confrontos.', 'Depois parta para resistência mágica e itens de aura para ajudar o time.']
    },
    {
        id: 'bd2', cat: 'Build', title: 'Suporte — sustentar o time', img: 'Kelvin.png', date: '14 out 2026',
        desc: 'Cura, escudo e utilidade para manter o time vivo.',
        items: [['Foco Mental', 500], ['Eco Arcano', 1250], ['Surto de Energia', 1250], ['Ruptura Espiritual', 3000], ['Ápice Arcano', 6200]],
        body: ['Priorize itens de espírito para melhorar curas e escudos.', 'Fique atrás da linha de frente e use a utilidade nos momentos certos.']
    },
    {
        id: 'bd3', cat: 'Build', title: 'Carry — dano à distância', img: 'Vindicta.png', date: '13 out 2026',
        desc: 'Itens de dano e cadência para derreter os inimigos.',
        items: [['Munição Reforçada', 500], ['Disparo Rápido', 500], ['Cano Longo', 1250], ['Rajada Perfurante', 3000], ['Frenesi de Combate', 6200]],
        body: ['Aumente o dano por tiro e a cadência antes de itens defensivos.', 'Posicione-se atrás do time e aproveite os erros dos inimigos.']
    },
    {
        id: 'bd4', cat: 'Build', title: 'Assassino — matar e escapar', img: 'Sinclair.png', date: '12 out 2026',
        desc: 'Mobilidade e explosão de dano para eliminar alvos isolados.',
        items: [['Munição Reforçada', 500], ['Disparo Rápido', 500], ['Pente Estendido', 1250], ['Rajada Perfurante', 3000], ['Frenesi de Combate', 6200]],
        body: ['Busque alvos isolados e use a mobilidade para entrar e sair.', 'Compre itens de fuga se a partida estiver difícil.']
    },
    {
        id: 'bd5', cat: 'Build', title: 'Controle — dominar as lutas', img: 'Dynamo.png', date: '11 out 2026',
        desc: 'Utilidade em área para virar as lutas de equipe.',
        items: [['Foco Mental', 500], ['Eco Arcano', 1250], ['Escudo Pulsante', 3000], ['Ruptura Espiritual', 3000], ['Ápice Arcano', 6200]],
        body: ['Reduza a recarga para usar as habilidades de controle mais vezes.', 'Guarde a habilidade principal para o momento decisivo da luta.']
    }
];

/* As builds mostradas na aba Builds vêm do arquivo gerado data/builds.js: são as
   builds mais usadas de cada herói, com a ordem real de compra e o win rate das
   partidas. A lista BUILD_EXEMPLO acima só entra se esse arquivo não existir. */
const BUILDS = (window.BUILDS_REAIS && window.BUILDS_REAIS.lista && window.BUILDS_REAIS.lista.length)
    ? window.BUILDS_REAIS.lista
    : BUILD_EXEMPLO;

/* ================= início ================= */
document.addEventListener('DOMContentLoaded', () => {
    applyProfile();
    updateFavCount();
    initSections();
    initHeroes();
    initContents();
    initBuildCreator();
    initCompare();
    initCounters();
    initStats();
    initElos();
    initHome();
    initGlossario();
    initItens();
    initComecando();
    initRanking();
    renderHistorico();
    initMap();
    initEvents();
    initQuiz();
    initProfile();
    initModals();
    initInstalar();
    initMira();
    initBusca();
    initSteam();
    initToast();
    initToTop();
    fixShareMeta();
    updateChip();
    checkSharedCard();
    checkBuildLink();
    checkCompareLink();
    window.addEventListener('hashchange', () => {
        checkSharedCard();
        checkBuildLink();
        checkCompareLink();
    });
    registrarApp();
    initOffline();
});

/* ================= aviso "sem internet" =================
   Quando o navegador avisa que a conexão caiu, mostramos uma
   barrinha discreta dizendo que o site está mostrando o que já
   foi baixado. (As páginas geradas fazem o mesmo pelo pwa.js.) */
function initOffline() {
    const atualizar = () => {
        let barra = $('#barraOffline');
        if (!barra) {
            barra = document.createElement('div');
            barra.id = 'barraOffline';
            barra.className = 'offline-bar';
            barra.setAttribute('role', 'status');
            barra.innerHTML = '<i class="fa-solid fa-wifi"></i><span>Você está sem internet. Mostrando o que já foi baixado.</span>';
            document.body.appendChild(barra);
        }
        document.body.classList.toggle('offline', navigator.onLine === false);
    };
    window.addEventListener('online', atualizar);
    window.addEventListener('offline', atualizar);
    atualizar();
}

/* ================= app instalável (PWA) =================
   O sw.js deixa o site abrir mais rápido e funcionar mesmo com
   internet ruim. Se o navegador não suportar, o site segue normal. */
function registrarApp() {
    if (!('serviceWorker' in navigator)) return;
    if (!/^https?:$/.test(location.protocol)) return;   // só funciona publicado/servidor local

    /* Na PRIMEIRA visita o app se instala (nada a avisar). A partir da
       segunda, quando o site troca de versão, o aviso "Atualizar agora"
       aparece — assim ninguém fica preso na versão antiga. */
    let jaEraControlada = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (jaEraControlada) mostrarAvisoVersao();
    });

    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').then((reg) => {
            // já existe uma versão nova esperando? avisa agora.
            if (reg.waiting && navigator.serviceWorker.controller) mostrarAvisoVersao();

            // baixou uma versão nova e ela terminou de instalar? avisa.
            reg.addEventListener('updatefound', () => {
                const novo = reg.installing;
                if (!novo) return;
                novo.addEventListener('statechange', () => {
                    if (novo.state === 'installed' && navigator.serviceWorker.controller) mostrarAvisoVersao();
                });
            });

            // procura atualização quando a pessoa volta para a aba (economiza internet)
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible') reg.update().catch(() => {});
            });
        }).catch(() => {});
    });
}

/* Avisinho que aparece quando o site tem uma versão nova publicada. */
function mostrarAvisoVersao() {
    if ($('#avisoVersao')) return;
    const cx = document.createElement('div');
    cx.id = 'avisoVersao';
    cx.className = 'aviso-versao';
    cx.setAttribute('role', 'status');
    cx.setAttribute('aria-live', 'polite');
    cx.innerHTML = `<i class="fa-solid fa-rotate"></i>
        <span>Nova versão do site disponível!</span>
        <button type="button" class="btn btn-lime btn-sm" id="avisoAtualizar">Atualizar agora</button>
        <button type="button" class="aviso-x" id="avisoFechar" aria-label="Fechar aviso"><i class="fa-solid fa-xmark"></i></button>`;
    document.body.appendChild(cx);
    $('#avisoAtualizar', cx).addEventListener('click', () => {
        $('#avisoAtualizar', cx).innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Atualizando...';
        location.reload();
    });
    $('#avisoFechar', cx).addEventListener('click', () => cx.remove());
}

/* ================= janela (modal) genérica =================
   Serve para abrir qualquer conteúdo numa janelinha (fechada no X,
   no clique fora ou com a tecla Esc). */
function abrirJanela(html) {
    const caixa = $('#contentModalBox');
    if (!caixa) return;
    caixa.innerHTML = '<button class="modal-close" data-close="contentModal" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button><div class="cm-body">' + html + '</div>';
    openOverlay($('#contentModal'));
}

/* ================= instalar o app (PWA) =================
   O botão só aparece quando o navegador permite instalar ("beforeinstallprompt").
   No iPhone o Safari não avisa nada: nesse caso o botão abre o passo a passo. */
function initInstalar() {
    const botao = $('#btnInstalar');
    if (!botao) return;
    const jaInstalado = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    if (jaInstalado) return;                     // já está aberto como app

    const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    let convite = null;

    window.addEventListener('beforeinstallprompt', (evento) => {
        evento.preventDefault();                 // guardamos para tocar no nosso botão
        convite = evento;
        botao.hidden = false;
    });
    if (ehIOS) botao.hidden = false;             // iPhone: mostramos o passo a passo

    botao.addEventListener('click', async () => {
        if (convite) {
            convite.prompt();
            try {
                const escolha = await convite.userChoice;
                if (escolha && escolha.outcome === 'accepted') {
                    botao.hidden = true;
                    showToast('App instalado! O ícone está junto dos seus apps.');
                }
            } catch (e) { /* se o navegador recusar, não acontece nada */ }
            convite = null;
            return;
        }
        abrirJanela(`
            <h2 class="cm-title">Instalar o app</h2>
            <p class="muted-txt">${ehIOS
                ? 'No iPhone e no iPad o Safari não deixa o site pedir sozinho. É rapidinho:'
                : 'O seu navegador não mostrou o convite, mas dá para instalar na mão:'}</p>
            <ol class="cx-passos">
                <li>${ehIOS ? 'Toque em <b>Compartilhar</b> (o quadrado com a seta para cima).' : 'Abra o menu do navegador (os três pontinhos).'}</li>
                <li>Escolha <b>Adicionar à Tela de Início</b>${ehIOS ? '' : ' ou <b>Instalar app</b>'}.</li>
                <li>Confirme. O ícone da Central Deadlock aparece junto dos seus apps.</li>
            </ol>
            <p class="muted-txt">Dentro do app, o site abre em tela cheia e carrega mais rápido.</p>`);
    });

    window.addEventListener('appinstalled', () => { botao.hidden = true; });
}

/* ================= minha mira (crosshair) =================
   Lê o código da mira do jogo (aquele que começa com "DL.") pelo serviço
   público de dados do Deadlock, desenha a mira em tamanho grande e explica
   cada ajuste em português. Nada é guardado em lugar nenhum. */
const CX_API = 'https://api.deadlock-api.com/v1/crosshair';
let cxCodigo = '';

function corDeRGB(r, g, b) {
    const pedaco = (valor) => Math.max(0, Math.min(255, parseInt(valor, 10) || 0)).toString(16).padStart(2, '0');
    return '#' + pedaco(r) + pedaco(g) + pedaco(b);
}

function initMira() {
    const campo = $('#cxCodigo');
    const botao = $('#cxVer');
    if (!campo || !botao) return;

    const avisar = (texto, erro) => {
        const caixa = $('#cxAviso');
        if (!caixa) return;
        caixa.textContent = texto || '';
        caixa.classList.toggle('erro', !!erro);
        caixa.hidden = !texto;
    };

    const desenharDetalhes = (c) => {
        const pct = (v) => Math.round((parseFloat(v) || 0) * 100) + '%';
        const linhas = [
            ['Formato', c.themed ? 'Mira com tema (colorida do jogo)' : 'Mira padrão'],
            ['Barrinhas', `${c.pip_width}px de espessura · ${c.pip_height}px de comprimento`],
            ['Espaço no meio', `${c.pip_gap}px ${c.pip_gap_static ? '(fixo)' : '(acompanha o alvo)'}`],
            ['Opacidade das barrinhas', pct(c.pip_opacity)],
            ['Ponto do meio', (c.dot_size > 0 ? `${c.dot_size}px · opacidade ${pct(c.dot_opacity)}` : 'sem ponto no meio')],
            ['Contorno', ((c.pip_outline_border || c.dot_outline_border)
                ? `${c.pip_outline_border}px nas barrinhas · ${c.dot_outline_border}px no ponto`
                : 'sem contorno')],
        ];
        const cor = corDeRGB(c.color_r, c.color_g, c.color_b);
        const corBorda = corDeRGB(c.outline_color_r, c.outline_color_g, c.outline_color_b);
        $('#cxDetalhes').innerHTML =
            '<div class="cx-sec">O que a sua mira tem</div>' +
            linhas.map(([rotulo, valor]) => `<div class="cx-item"><span>${esc(rotulo)}</span><b>${esc(String(valor))}</b></div>`).join('') +
            '<div class="cx-sec">Cores</div>' +
            `<div class="cx-cores">
                <span><i style="background:${cor}"></i> Mira ${cor}</span>
                <span><i style="background:${corBorda}"></i> Contorno ${corBorda}</span>
            </div>`;
        $('#cxImagem').src = `${CX_API}/code/image?code=${encodeURIComponent(cxCodigo)}&scale=8&screen_height=2160`;
        $('#cxResultado').hidden = false;
    };

    const ver = async () => {
        const codigo = campo.value.trim();
        if (!codigo) { avisar('Cole o código da sua mira primeiro.', true); return; }
        if (!/^DL\./i.test(codigo)) { avisar('Esse código não parece de mira: ele precisa começar com "DL." (veja em Configurações › Mira, no jogo).', true); return; }
        botao.disabled = true;
        avisar('Lendo a sua mira...');
        try {
            const resposta = await fetch(`${CX_API}/code/settings?code=${encodeURIComponent(codigo)}`);
            if (!resposta.ok) throw new Error('codigo invalido');
            const c = await resposta.json();
            cxCodigo = codigo;
            desenharDetalhes(c);
            avisar('');
        } catch (e) {
            $('#cxResultado').hidden = true;
            avisar('Não consegui ler esse código. Confira se copiou ele inteiro (começa com "DL.").', true);
        } finally {
            botao.disabled = false;
        }
    };

    botao.addEventListener('click', ver);
    campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') ver(); });

    const copiar = $('#cxCopiar');
    if (copiar) copiar.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(cxCodigo);
            showToast('Código copiado!');
        } catch (e) {
            showToast('Não deu para copiar. Selecione o código e copie na mão.', 'error');
        }
    });
}

/* ================= painel do Steam (dentro de "Meu Perfil") =================
   O jogador digita o nick do Steam e o site mostra as partidas DE VERDADE
   dele: win rate, KDA, herói mais jogado e os últimos jogos. Os números vêm
   do serviço público deadlock-api.com e o escolhido fica salvo só no seu
   navegador (localStorage) — nada é enviado para lugar nenhum. */
const STEAM_API = 'https://api.deadlock-api.com/v1';
let steamJogador = store.get('cdl_steam', null);
let steamDados = null;

function steamPedir(caminho) {
    return fetch(STEAM_API + caminho).then((resposta) => {
        if (!resposta.ok) throw new Error('erro ' + resposta.status);
        return resposta.json();
    });
}

function steamNumero(valor) {
    return (Number(valor) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function steamPorcento(valor) {
    return (Number(valor) || 0).toFixed(1).replace('.', ',') + '%';
}

function steamDuracao(segundos) {
    const minutos = Math.round((Number(segundos) || 0) / 60);
    if (minutos < 60) return minutos + ' min';
    return Math.floor(minutos / 60) + 'h ' + (minutos % 60) + 'min';
}

function steamData(unix) {
    const d = new Date((Number(unix) || 0) * 1000);
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

/* O elo de verdade: o "badge" do jogo é elo (2 primeiros dígitos) + subtier. */
function steamBrasao(badge) {
    const elos = window.ELOS;
    if (!badge || !elos || !elos.todos) return null;
    const tier = Math.floor(Number(badge) / 10);
    const sub = Number(badge) % 10;
    const achado = elos.todos.filter(e => e.tier === tier)[0];
    if (!achado || !achado.img) return null;
    return { img: achado.img, nome: achado.nome, sub: sub };
}

function steamAcharConta(lista, id) {
    return lista.filter(j => String(j.account_id) === String(id))[0] || null;
}

function steamMostrarAchados(lista) {
    const caixa = $('#steamAchados');
    if (!caixa) return;
    caixa.hidden = false;
    caixa.innerHTML = lista.map((j, i) => `
        <button type="button" class="steam-achado" data-i="${i}">
            <img src="${esc(j.avatarmedium || j.avatar || '')}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
            <span>
                <b>${esc(j.personaname || 'Jogador')}</b>
                <small>${j.matches_played_last_30d ? j.matches_played_last_30d + ' partidas nos últimos 30 dias' : 'conta do Steam'}</small>
            </span>
            <i class="fa-solid fa-chevron-right"></i>
        </button>`).join('');
    $$('.steam-achado', caixa).forEach((b) => b.addEventListener('click', () => {
        const j = lista[Number(b.dataset.i)];
        if (!j) return;
        caixa.hidden = true;
        steamCarregar(j.account_id, j.personaname, j.avatarfull || j.avatar, j.profileurl);
    }));
}

async function steamCarregar(id, nome, avatar, link) {
    const alvo = $('#steamPerfil');
    if (!alvo) return;
    alvo.innerHTML = '<p class="steam-carregando"><i class="fa-solid fa-spinner fa-spin"></i> Buscando as suas partidas de verdade...</p>';
    try {
        const respostas = await Promise.all([
            steamPedir('/players/' + id + '/rank').catch(() => null),
            steamPedir('/players/' + id + '/match-history')
        ]);
        steamJogador = { id: id, nome: nome || 'Jogador', avatar: avatar || '', link: link || '' };
        store.set('cdl_steam', steamJogador);
        steamDados = { jogador: steamJogador, elo: respostas[0], partidas: respostas[1] || [] };
        steamDesenhar();
    } catch (e) {
        alvo.innerHTML = '<p class="steam-aviso erro"><i class="fa-solid fa-triangle-exclamation"></i> Não consegui carregar as partidas agora. Confira a sua internet e tente de novo.</p>';
    }
}

function steamDesenhar() {
    const alvo = $('#steamPerfil');
    if (!alvo || !steamDados) return;
    const jogador = steamDados.jogador;
    const todas = steamDados.partidas || [];
    // o resultado de verdade: o time do jogador x o time que ganhou a partida
    const ganhouJogo = (m) => m.player_team === m.match_result;
    const contadas = todas
        .filter(m => (m.player_team === 0 || m.player_team === 1) && (m.match_result === 0 || m.match_result === 1))
        .sort((a, b) => Number(b.start_time) - Number(a.start_time));
    const vitorias = contadas.filter(ganhouJogo).length;
    const abates = contadas.reduce((s, m) => s + (Number(m.player_kills) || 0), 0);
    const mortes = contadas.reduce((s, m) => s + (Number(m.player_deaths) || 0), 0);
    const ajudas = contadas.reduce((s, m) => s + (Number(m.player_assists) || 0), 0);
    const winRate = contadas.length ? (vitorias * 100 / contadas.length) : 0;
    const kda = mortes > 0 ? (abates + ajudas) / mortes : (abates + ajudas);

    // heróis mais jogados
    const porHeroi = [];
    contadas.forEach(m => {
        const h = heroiPorApiId(m.hero_id);
        const chave = h ? h.name : 'Herói ' + m.hero_id;
        let registro = porHeroi.filter(x => x.chave === chave)[0];
        if (!registro) { registro = { chave: chave, heroi: h, jogos: 0, vitorias: 0 }; porHeroi.push(registro); }
        registro.jogos++;
        if (ganhouJogo(m)) registro.vitorias++;
    });
    porHeroi.sort((a, b) => b.jogos - a.jogos);

    const elo = steamBrasao(steamDados.elo && steamDados.elo.badge);
    const favoritos = porHeroi.slice(0, 3).map(f => `
        <div class="steam-fav">
            ${f.heroi ? `<img src="assets/heroes/${esc(f.heroi.file)}" alt="" loading="lazy">` : '<i class="fa-solid fa-masks-theater"></i>'}
            <div>
                <b>${esc(f.chave)}</b>
                <small>${f.jogos} ${f.jogos > 1 ? 'partidas' : 'partida'} · ${steamPorcento(f.vitorias * 100 / f.jogos)} de vitória</small>
            </div>
        </div>`).join('');

    const ultimos = contadas.slice(0, 20).map(m => {
        const h = heroiPorApiId(m.hero_id);
        const ganhou = ganhouJogo(m);
        const mortesJogo = Number(m.player_deaths) || 0;
        const kd = mortesJogo > 0 ? ((Number(m.player_kills) || 0) + (Number(m.player_assists) || 0)) / mortesJogo : ((Number(m.player_kills) || 0) + (Number(m.player_assists) || 0));
        return `<div class="steam-jogo ${ganhou ? 'ganhou' : 'perdeu'}">
            <span class="steam-jogo-res">${ganhou ? 'Vitória' : 'Derrota'}</span>
            <span class="steam-jogo-heroi">
                ${h ? `<img src="assets/heroes/${esc(h.file)}" alt="" loading="lazy">` : ''}
                <b>${esc(h ? h.name : 'Herói ' + m.hero_id)}</b>
            </span>
            <span class="steam-jogo-nums"><b>${m.player_kills}/${m.player_deaths}/${m.player_assists}</b><small>KDA ${steamNumero(kd)} · ${steamDuracao(m.match_duration_s)} · ${steamData(m.start_time)}</small></span>
        </div>`;
    }).join('');

    alvo.innerHTML = `
        <div class="steam-cabeca">
            <img class="steam-avatar" src="${esc(jogador.avatar || '')}" alt="" onerror="this.style.visibility='hidden'">
            <div class="steam-quem">
                <b>${esc(jogador.nome || 'Jogador')}</b>
                <small>${contadas.length} ${contadas.length === 1 ? 'partida no histórico' : 'partidas no histórico'}</small>
                ${jogador.link ? `<a href="${esc(jogador.link)}" target="_blank" rel="noopener">Ver no Steam <i class="fa-solid fa-arrow-up-right-from-square"></i></a>` : ''}
            </div>
            ${elo ? `<div class="steam-elo">
                <img src="${esc(elo.img)}" alt="Brasão do elo ${esc(elo.nome)}">
                <div><b>${esc(elo.nome)}</b><small>subtier ${elo.sub}</small></div>
            </div>` : ''}
            <div class="steam-acoes">
                <button type="button" class="btn btn-dark btn-sm" id="steamAtualizar"><i class="fa-solid fa-rotate"></i> Atualizar</button>
                <button type="button" class="btn btn-dark btn-sm" id="steamTrocar"><i class="fa-solid fa-right-left"></i> Trocar jogador</button>
            </div>
        </div>

        <div class="pg-stats steam-numeros">
            <div class="pg-stat"><b>${steamPorcento(winRate)}</b><small>win rate</small></div>
            <div class="pg-stat"><b>${steamNumero(kda)}</b><small>KDA médio</small></div>
            <div class="pg-stat"><b>${abates}/${mortes}/${ajudas}</b><small>abates / mortes / ajudas</small></div>
            <div class="pg-stat"><b>${contadas.length}</b><small>partidas analisadas</small></div>
        </div>

        ${favoritos ? '<div class="steam-sec">Seus heróis mais jogados</div><div class="steam-favs">' + favoritos + '</div>' : ''}

        <div class="steam-sec">Últimos jogos</div>
        <div class="steam-jogos">${ultimos || '<p class="muted-txt">Esse jogador ainda não tem partidas com resultado registradas.</p>'}</div>
        <p class="stat-fonte"><i class="fa-solid fa-database"></i> Partidas de verdade do jogador, via deadlock-api.com</p>`;

    const atualizar = $('#steamAtualizar');
    if (atualizar) atualizar.addEventListener('click', () => steamCarregar(jogador.id, jogador.nome, jogador.avatar, jogador.link));
    const trocar = $('#steamTrocar');
    if (trocar) trocar.addEventListener('click', () => {
        steamDados = null;
        alvo.innerHTML = '';
        const campo = $('#steamCampo');
        if (campo) { campo.value = ''; campo.focus(); }
    });
}

function initSteam() {
    const campo = $('#steamCampo');
    const botao = $('#steamProcurar');
    if (!campo || !botao) return;

    const avisar = (texto, erro) => {
        const caixa = $('#steamAviso');
        if (!caixa) return;
        caixa.textContent = texto || '';
        caixa.classList.toggle('erro', !!erro);
        caixa.hidden = !texto;
    };

    // aceita três formas: nick, link do perfil ou ID (SteamID64 / ID da conta)
    const contaDoTexto = (bruto) => {
        const txt = String(bruto || '').trim();
        if (!txt) return 0;
        const doPerfil = txt.match(/\/profiles\/(\d{16,17})/);
        if (doPerfil) return Number(BigInt(doPerfil[1]) - 76561197960265728n);
        if (/^\d{16,17}$/.test(txt)) return Number(BigInt(txt) - 76561197960265728n);
        if (/^\d{5,10}$/.test(txt)) return Number(txt);
        return 0;
    };

    const procurar = async () => {
        let nick = campo.value.trim();
        if (nick.length < 2) { avisar('Digite pelo menos 2 letras do seu nick no Steam (ou cole o link do perfil).', true); return; }
        botao.disabled = true;
        try {
            const conta = contaDoTexto(nick);
            if (conta) {
                avisar('Buscando a conta ' + conta + '...');
                const perfis = await steamPedir('/players/steam?account_ids=' + conta).catch(() => []);
                const p = (perfis && perfis[0]) || {};
                avisar('');
                campo.value = p.personaname || String(conta);
                await steamCarregar(conta, p.personaname, p.avatarfull || p.avatar, p.profileurl);
                return;
            }
            // link com nome personalizado (steamcommunity.com/id/fulano): procura pelo nome
            const vaidade = nick.match(/\/id\/([^\/?#]+)/);
            if (vaidade) nick = decodeURIComponent(vaidade[1]).replace(/[+_]/g, ' ');
            avisar('Procurando "' + nick + '" no Steam...');
            const achados = await steamPedir('/players/steam-search?limit=8&search_query=' + encodeURIComponent(nick));
            if (!achados || !achados.length) {
                avisar('Não achei ninguém com esse nick. Confira a escrita, cole o link do perfil ou o ID da conta.', true);
                return;
            }
            avisar(achados.length === 1 ? 'Achei 1 jogador — é você?' : 'Achei ' + achados.length + ' jogadores — escolha o seu:');
            steamMostrarAchados(achados);
        } catch (e) {
            avisar('Não consegui falar com o serviço de dados agora. Tente de novo em instantes.', true);
        } finally {
            botao.disabled = false;
        }
    };

    botao.addEventListener('click', procurar);
    campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') procurar(); });

    // já tem alguém salvo? então mostra de novo (sem precisar digitar)
    if (steamJogador && steamJogador.id) {
        campo.value = steamJogador.nome || '';
        steamCarregar(steamJogador.id, steamJogador.nome, steamJogador.avatar, steamJogador.link);
    }
}

/* ================= busca global (Ctrl + K) =================
   Acha herói, item, notícia, tela e termo do glossário num lugar só,
   de qualquer tela do site. Abre com Ctrl + K (⌘ + K no Mac) ou pelo
   botão de lupa no menu. */
let buscaIndice = null;
let buscaAchados = [];
let buscaEscolha = 0;

function semAcento(texto) {
    return String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function indiceBusca() {
    if (buscaIndice) return buscaIndice;
    const itens = [];

    // telas do site
    $$('.nav-item[data-section]').forEach(n => {
        const nome = n.textContent.trim();
        itens.push({
            tipo: 'Tela', nome: nome, sub: 'Abrir esta tela do site', icone: 'fa-table-columns',
            chave: nome, abrir: () => showSection(n.dataset.section)
        });
    });

    // heróis
    HEROES.forEach(h => itens.push({
        tipo: 'Herói', nome: h.name, sub: [h.arch, h.role].filter(Boolean).join(' · '),
        icone: 'fa-user-ninja', img: 'assets/heroes/' + h.file,
        chave: [h.name, h.arch, h.role, h.tier, (h.skills || []).map(s => s.name + ' ' + s.desc).join(' ')].join(' '),
        abrir: () => openHero(h.name)
    }));

    // itens da loja
    const g = dadosJogo();
    if (g && g.itens) Object.keys(g.itens).forEach(id => {
        const it = g.itens[id];
        itens.push({
            tipo: 'Item', nome: it.n, icone: 'fa-shield-halved',
            sub: (ITEM_TIPO_NOME[it.s] || 'Item') + (it.c ? ' · ' + money(it.c) + ' almas' : ''),
            chave: [it.n, it.en, it.d, it.s].join(' '), abrir: () => openItem(id)
        });
    });

    // notícias, guias e builds
    const noticias = [];
    (typeof STEAM_ARTICLES !== 'undefined' ? STEAM_ARTICLES : []).concat(NEWS).forEach(a => {
        if (!noticias.some(x => x.id === a.id)) noticias.push(a);
    });
    noticias.forEach(a => itens.push({
        tipo: 'Notícia', nome: tituloPT(a), sub: a.date || '', icone: 'fa-newspaper',
        chave: [tituloPT(a), a.title, a.desc, a.cat].join(' '), abrir: () => openArticle(a.id)
    }));
    GUIDES.forEach(a => itens.push({
        tipo: 'Guia', nome: tituloPT(a), sub: a.desc || '', icone: 'fa-book-open',
        chave: [tituloPT(a), a.title, a.desc].join(' '), abrir: () => openArticle(a.id)
    }));
    BUILDS.forEach(a => itens.push({
        tipo: 'Build', nome: tituloPT(a), sub: a.desc || '', icone: 'fa-cubes',
        chave: [tituloPT(a), a.title, a.desc,
            (a.items || []).map(x => x[0]).join(' '),
            (a.builds || []).map(b => b.nome + ' ' + itensDaBuildNomes(b.itens)).join(' ')].join(' '),
        abrir: () => openArticle(a.id)
    }));

    // glossário (lido da própria lista da tela, então nunca sai de sincronia)
    $$('#glossList .glossary-item').forEach(el => {
        const titulo = el.querySelector('h3');
        if (!titulo) return;
        const nome = titulo.textContent.trim();
        const texto = el.querySelector('p');
        itens.push({
            tipo: 'Glossário', nome: nome, sub: (texto ? texto.textContent : '').slice(0, 80), icone: 'fa-book',
            chave: nome + ' ' + (texto ? texto.textContent : ''),
            abrir: () => { showSection('glossario'); setTimeout(() => destacarGlossario(nome), 60); }
        });
    });

    buscaIndice = itens;
    return itens;
}

function destacarGlossario(nome) {
    const el = $$('#glossList .glossary-item').find(x => {
        const t = x.querySelector('h3');
        return t && t.textContent.trim() === nome;
    });
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.classList.add('gloss-destaque');
    setTimeout(() => el.classList.remove('gloss-destaque'), 2600);
}

function pontuarBusca(item, termo) {
    const nome = semAcento(item.nome);
    if (nome === termo) return 100;
    if (nome.indexOf(termo) === 0) return 80;
    if (nome.split(/[\s(–-]+/).some(p => p.indexOf(termo) === 0)) return 65;
    if (nome.includes(termo)) return 50;
    if (semAcento(item.chave).includes(termo)) return 20;
    return 0;
}

function marcarTermo(texto, termo) {
    if (!termo) return esc(texto);
    const i = semAcento(texto).indexOf(termo);
    if (i < 0) return esc(texto);
    return esc(texto.slice(0, i)) + '<mark>' + esc(texto.slice(i, i + termo.length)) + '</mark>' + esc(texto.slice(i + termo.length));
}

function botaoBusca(item, termo, i) {
    return '<button type="button" class="busca-item" data-i="' + i + '">' +
        '<span class="busca-ico">' + (item.img
            ? '<img src="' + esc(item.img) + '" alt="" loading="lazy">'
            : '<i class="fa-solid ' + item.icone + '"></i>') + '</span>' +
        '<span class="busca-txt"><b>' + marcarTermo(item.nome, termo) + '</b><small>' + esc(item.sub) + '</small></span>' +
        '<span class="busca-tipo">' + esc(item.tipo) + '</span></button>';
}

function renderBusca(termo) {
    const lista = $('#buscaLista');
    if (!lista) return;
    const t = semAcento(termo).trim();

    if (!t) {
        buscaAchados = indiceBusca().filter(x => x.tipo === 'Tela');
        lista.innerHTML = '<div class="busca-sec">Telas do site</div>' + buscaAchados.map((x, i) => botaoBusca(x, '', i)).join('');
    } else {
        buscaAchados = indiceBusca()
            .map(x => ({ x: x, p: pontuarBusca(x, t) }))
            .filter(r => r.p > 0)
            .sort((a, b) => b.p - a.p || a.x.nome.length - b.x.nome.length)
            .slice(0, 30)
            .map(r => r.x);
        lista.innerHTML = buscaAchados.length
            ? '<div class="busca-sec">' + buscaAchados.length + ' resultado' + (buscaAchados.length > 1 ? 's' : '') + '</div>' +
              buscaAchados.map((x, i) => botaoBusca(x, t, i)).join('')
            : '<div class="busca-vazio"><i class="fa-regular fa-face-frown"></i>Nada encontrado para "<b>' + esc(termo) + '</b>".<br>Tente o nome de um herói, de um item ou um termo do glossário.</div>';
    }
    buscaEscolha = 0;
    pintarBusca();
}

function pintarBusca() {
    const botoes = $$('#buscaLista .busca-item');
    botoes.forEach((b, i) => b.classList.toggle('on', i === buscaEscolha));
    if (botoes[buscaEscolha]) botoes[buscaEscolha].scrollIntoView({ block: 'nearest' });
}

function escolherBusca(i) {
    const item = buscaAchados[i];
    if (!item) return;
    if (typeof window.cdlTrack === 'function') window.cdlTrack('busca_escolher', { tipo: item.tipo || '' });
    fecharBusca();
    setTimeout(() => item.abrir(), 90);
}

function abrirBusca() {
    const modal = $('#buscaModal');
    if (!modal) return;
    if (typeof window.cdlTrack === 'function') window.cdlTrack('busca_abrir');
    const campo = $('#buscaCampo');
    if (campo) campo.value = '';
    renderBusca('');
    openOverlay(modal);
    if (campo) setTimeout(() => campo.focus(), 40);
}

function fecharBusca() {
    const modal = $('#buscaModal');
    if (modal) closeOverlay(modal);
}

function initBusca() {
    const modal = $('#buscaModal');
    const campo = $('#buscaCampo');
    const lista = $('#buscaLista');
    if (!modal || !campo || !lista) return;

    $$('[data-busca]').forEach(b => b.addEventListener('click', (e) => { e.preventDefault(); abrirBusca(); }));

    campo.addEventListener('input', () => renderBusca(campo.value));
    campo.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); buscaEscolha = Math.min(buscaAchados.length - 1, buscaEscolha + 1); pintarBusca(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); buscaEscolha = Math.max(0, buscaEscolha - 1); pintarBusca(); }
        else if (e.key === 'Enter') { e.preventDefault(); escolherBusca(buscaEscolha); }
        else if (e.key === 'Escape') { e.preventDefault(); fecharBusca(); }
    });

    lista.addEventListener('click', (e) => {
        const b = e.target.closest('.busca-item');
        if (b) escolherBusca(Number(b.dataset.i));
    });

    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && semAcento(e.key) === 'k') { e.preventDefault(); abrirBusca(); return; }
        if (e.key === 'Escape' && modal.classList.contains('show')) fecharBusca();
    });

    // veio de outra página pelo link "Buscar no site" (index.html#buscar)
    if (location.hash === '#buscar') {
        abrirBusca();
        if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    }
}

/* ================= navegação ================= */
function showSection(id) {
    const target = document.getElementById(id);
    if (!target || !target.classList.contains('section')) return;
    $$('.section').forEach(s => s.classList.toggle('active', s.id === id));
    $$('.nav-item[data-section]').forEach(n => n.classList.toggle('active', n.getAttribute('data-section') === id));
    if (!stats.visited[id]) { stats.visited[id] = 1; saveStats(); }
    if (typeof window.cdlTrack === 'function') window.cdlTrack('secao', { secao: id });
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (id === 'favoritos') renderFavs();
    if (id === 'perfil') renderProfileUI();
}

/* ================= voltar ao topo ================= */
function initToTop() {
    const btn = $('#toTop');
    if (!btn) return;
    const checar = () => btn.classList.toggle('show', window.scrollY > 500);
    window.addEventListener('scroll', checar, { passive: true });
    window.addEventListener('resize', checar);
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    checar();
}

/* ================= compartilhamento (og:image) ================= */
function fixShareMeta() {
    // quando o site estiver publicado (http/https), aponta as URLs de
    // compartilhamento para o endereço real, seja qual for o domínio.
    if (!/^https?:/.test(location.protocol)) return;
    const base = location.href.split('#')[0].split('?')[0].replace(/index\.html$/, '');
    const trocar = (sel, valor) => { const m = document.querySelector(sel); if (m) m.setAttribute('content', valor); };
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', base);
    trocar('meta[property="og:url"]', base);
    trocar('meta[property="og:image"]', base + 'assets/brand/share.jpg');
    trocar('meta[name="twitter:image"]', base + 'assets/brand/share.jpg');
}

function initSections() {
    const sidebar = $('#sidebar');
    const overlay = $('#sidebarOverlay');
    const menuBurger = $('#menuBurger');
    let focoSidebarAnterior = null;

    const abrirSidebar = () => {
        focoSidebarAnterior = document.activeElement;
        sidebar.classList.add('open');
        overlay.classList.add('show');
        document.body.style.overflow = 'hidden';
        if (menuBurger) menuBurger.setAttribute('aria-expanded', 'true');
        setTimeout(() => {
            const alvo = sidebar.querySelector('.sidebar-close') || focaveisEm(sidebar)[0];
            if (alvo) alvo.focus();
        }, 30);
    };

    const closeSidebar = () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('show');
        document.body.style.overflow = '';
        if (menuBurger) menuBurger.setAttribute('aria-expanded', 'false');
        if (focoSidebarAnterior && document.contains(focoSidebarAnterior)) {
            try { focoSidebarAnterior.focus({ preventScroll: true }); } catch (e) { focoSidebarAnterior.focus(); }
        }
        focoSidebarAnterior = null;
    };

    document.addEventListener('click', (e) => {
        const el = e.target.closest('[data-section],[data-goto]');
        if (!el) return;
        e.preventDefault();
        showSection(el.dataset.section || el.dataset.goto);
        closeSidebar();
    });

    document.addEventListener('keydown', (e) => {
        if (!sidebar.classList.contains('open')) return;
        if (e.key === 'Escape') {
            e.preventDefault();
            closeSidebar();
            return;
        }
        if (e.key !== 'Tab') return;
        const lista = focaveisEm(sidebar);
        if (!lista.length) return;
        const primeiro = lista[0];
        const ultimo = lista[lista.length - 1];
        if (e.shiftKey && document.activeElement === primeiro) {
            e.preventDefault();
            ultimo.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
            e.preventDefault();
            primeiro.focus();
        }
    });

    if (menuBurger) menuBurger.addEventListener('click', abrirSidebar);
    $('#closeSidebar').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        closeSidebar();
    });
    overlay.addEventListener('click', closeSidebar);
    $('#userChip').addEventListener('click', () => showSection('perfil'));
    $('#btnProfileTop').addEventListener('click', () => showSection('perfil'));
    $('#btnDownload').addEventListener('click', () => { openOverlay($('#downloadModal')); });

    // marca "coruja" se estiver de madrugada
    const h = new Date().getHours();
    if (h >= 0 && h < 5) { stats.night = 1; saveStats(); }

    const hash = window.location.hash.replace('#', '');
    if (hash && document.getElementById(hash) && document.getElementById(hash).classList.contains('section')) {
        showSection(hash);
    } else {
        showSection('home');
    }
}

/* ================= imagens que falham ================= */
/* Se uma imagem não carregar (internet oscilando, servidor reiniciando, etc.),
   o navegador tentava uma vez só e o site apagava a imagem: ela "sumia" e não
   voltava mais. Agora ele tenta mais duas vezes antes de desistir. */
function socorroImagem(img, tentativas) {
    const n = tentativas || 0;
    if (n >= 2) {
        img.onerror = null;
        img.classList.add('sem-foto');
        return;
    }
    img.onerror = null;
    setTimeout(() => {
        const base = String(img.getAttribute('src') || '').split('?')[0];
        img.onerror = () => socorroImagem(img, n + 1);
        img.src = base + '?tentativa=' + (n + 1); // tenta de novo, sem pegar a cópia guardada
    }, 450 * (n + 1));
}

/* ================= estandartes ================= */
function nomePartes(name) {
    const words = name.split(/\s+/).reduce((a, t) => { if (t === '&' && a.length) a[a.length - 1] += ' &'; else a.push(t); return a; }, []);
    return words.map(t => `<span>${esc(t)}</span>`).join(' ');
}
function pennant(hero, w) {
    const file = 'assets/heroes/' + hero.file;
    const soon = hero.soon ? '<div class="pen-soon">EM BREVE</div>' : '';
    return `<div class="pen" style="--w:${w}px">
        <div class="pen-in">
            <img class="pen-img" src="${file}" alt="${esc(hero.name)}" loading="lazy" onerror="socorroImagem(this)">
            ${soon}
            <div class="pen-name">${nomePartes(hero.name)}</div>
        </div>
    </div>`;
}

/* mostra "< 0,1%" quando o número é pequeno demais (senão fica "0%") */
function pickTxt(p) {
    const n = +p;
    return (isFinite(n) && n < 0.1) ? '< 0,1%' : p + '%';
}

function heroCard(hero, w) {
    // o que aparece embaixo da arte é escolhido em Meu Perfil > Site
    const c = profile.cards || PROFILE_DEF.cards;
    const tags = hero.soon
        ? '<span class="tag vio">Em breve</span>'
        : [
            c.papel ? `<span class="tag">${esc(hero.role)}</span>` : '',
            c.tier && hero.tier ? `<span class="tag ${tierClass(hero.tier)}">Tier ${esc(hero.tier)}</span>` : '',
            c.win && hero.win != null ? `<span class="tag cy">${esc(hero.win)}% win</span>` : '',
            c.pick && hero.pick != null ? `<span class="tag">${esc(hero.pick)}% pick</span>` : '',
            c.partidas && hero.partidas ? `<span class="tag">${Number(hero.partidas).toLocaleString('pt-BR')} partidas</span>` : '',
            c.kda && hero.kda ? `<span class="tag cy">${esc(hero.kda)} KDA</span>` : '',
            c.diff && hero.diff != null ? `<span class="tag">Aprender: ${esc(DIFF_LABEL[hero.diff])}</span>` : ''
        ].filter(Boolean).join('');
    const fmt = c.formato || 'pen';
    const art = 'assets/heroes/' + hero.file;
    const fav = `<button class="fav ${favs.includes(hero.name) ? 'on' : ''}" data-fav="${esc(hero.name)}" title="Favoritar">★</button>`;
    if (fmt === 'lista') {
        return `<article class="hc hc-lista" data-hero="${esc(hero.name)}" title="${esc(hero.name)}">
        <div class="hl-art"><img src="${art}" alt="${esc(hero.name)}" loading="lazy" onerror="socorroImagem(this)"></div>
        <div class="hl-info">
            <b class="hl-nome">${esc(hero.name)}</b>
            <div class="hc-tags">${tags}</div>
        </div>
        ${fav}
    </article>`;
    }
    return `<article class="hc${fmt === 'redondo' ? ' hc-redondo' : ''}" data-hero="${esc(hero.name)}" title="${esc(hero.name)}">
        <div class="hc-pen">
            ${pennant(hero, w)}
            ${fav}
        </div>
        ${fmt === 'redondo' ? `<div class="hc-nome">${nomePartes(hero.name)}</div>` : ''}
        <div class="hc-tags">${tags}</div>
    </article>`;
}
/* ================= heróis ================= */
let heroFilter = { q: '', role: 'Todos', sort: 'az' };
let renderHeroesGrid = () => { };

function initHeroes() {
    const grid = $('#heroesGrid');
    const search = $('#heroSearch');
    const sort = $('#heroSort');
    const rolesRow = $('#rolesRow');
    const subtitle = $('#heroSubtitle');

    subtitle.textContent = `${HEROES.length} heróis de Deadlock. Clique em um para ver os detalhes.`;

    const counts = { Todos: HEROES.length };
    ROLES.forEach(r => counts[r] = HEROES.filter(h => h.role === r).length);
    rolesRow.innerHTML = ['Todos', ...ROLES].map(r =>
        `<button class="pill ${r === heroFilter.role ? 'on' : ''}" data-role="${r}">${r} <small>${counts[r] || 0}</small></button>`
    ).join('');

    function render() {
        const term = heroFilter.q.trim().toLowerCase();
        const order = { az: 1, za: -1 }[heroFilter.sort] || 0;
        const idx = { S: 0, A: 1, B: 2, C: 3, D: 4 };

        let list = HEROES.filter(h => {
            const okRole = heroFilter.role === 'Todos' || h.role === heroFilter.role;
            const okTerm = !term || h.name.toLowerCase().includes(term);
            return okRole && okTerm;
        });
        // heróis "em breve" sempre no fim
        list.sort((a, b) => (a.soon - b.soon) || a.name.localeCompare(b.name));
        if (heroFilter.sort === 'za') list.sort((a, b) => (a.soon - b.soon) || b.name.localeCompare(a.name));
        else if (heroFilter.sort === 'tier') list.sort((a, b) => (a.soon - b.soon) || idx[a.tier] - idx[b.tier] || a.name.localeCompare(b.name));
        else if (heroFilter.sort === 'win') list.sort((a, b) => (a.soon - b.soon) || (+b.win) - (+a.win) || a.name.localeCompare(b.name));
        else if (heroFilter.sort === 'fav') list.sort((a, b) => (a.soon - b.soon) || (favs.includes(b.name) - favs.includes(a.name)) || a.name.localeCompare(b.name));

        grid.innerHTML = list.length
            ? list.map(h => heroCard(h, 138)).join('')
            : '<p style="color:var(--text-faint);grid-column:1/-1;text-align:center;padding:40px 0;">Nenhum herói encontrado.</p>';
    }
    renderHeroesGrid = render;

    search.addEventListener('input', e => { heroFilter.q = e.target.value; render(); });
    sort.addEventListener('change', e => { heroFilter.sort = e.target.value; render(); });
    rolesRow.addEventListener('click', e => {
        const b = e.target.closest('[data-role]'); if (!b) return;
        heroFilter.role = b.dataset.role;
        $$('.pill', rolesRow).forEach(p => p.classList.toggle('on', p === b));
        render();
    });
    $('#btnFilter').addEventListener('click', () => $('#filtersBar').classList.toggle('show'));

    // clique no card / favoritar (delegação global, cobre todas as grades)
    document.addEventListener('click', (e) => {
        const fav = e.target.closest('[data-fav]');
        if (fav) { e.preventDefault(); e.stopPropagation(); toggleFav(fav.dataset.fav); return; }
        const card = e.target.closest('.hc[data-hero]');
        if (card) { openHero(card.dataset.hero); }
    });

    render();
}

function toggleFav(name) {
    favs = favs.includes(name) ? favs.filter(x => x !== name) : [...favs, name];
    store.set('cdl_favs', favs);
    updateFavCount();
    $$(`[data-fav="${CSS.escape(name)}"]`).forEach(b => b.classList.toggle('on', favs.includes(name)));
    if ($('#favoritos').classList.contains('active')) renderFavs();
    renderProfileUI();
    renderHomeFeed();
    showToast(favs.includes(name) ? name + ' adicionado aos favoritos ★' : name + ' removido dos favoritos');
}

function favCountHTML() {
    const n = favs.filter(n => heroByName(n)).length;
    return '(' + n + ')';
}
function updateFavCount() {
    const el = $('#favCount');
    if (el) el.textContent = favCountHTML();
}
function renderFavs() {
    const grid = $('#favGrid');
    const list = favs.map(heroByName).filter(Boolean);
    updateFavCount();
    grid.innerHTML = list.length
        ? list.map(h => heroCard(h, 138)).join('')
        : '<p style="color:var(--text-faint);grid-column:1/-1;text-align:center;padding:40px 0;">Você ainda não favoritou nenhum herói. Clique na ★ de um estandarte.</p>';
}

/* ================= modal de herói ================= */
let heroTab = 'visao';
let heroCurrent = null;

const BUILD_PRESETS = {
    'Tanque': [['Pele Resistente', 500], ['Fôlego Extra', 500], ['Bateria de Vida', 1250], ['Escudo Pulsante', 3000], ['Colosso', 6200]],
    'Suporte': [['Foco Mental', 500], ['Eco Arcano', 1250], ['Surto de Energia', 1250], ['Ruptura Espiritual', 3000], ['Ápice Arcano', 6200]],
    'Carry': [['Munição Reforçada', 500], ['Disparo Rápido', 500], ['Cano Longo', 1250], ['Rajada Perfurante', 3000], ['Frenesi de Combate', 6200]],
    'Controle': [['Foco Mental', 500], ['Eco Arcano', 1250], ['Escudo Pulsante', 3000], ['Ruptura Espiritual', 3000], ['Ápice Arcano', 6200]],
    'Assassino': [['Munição Reforçada', 500], ['Disparo Rápido', 500], ['Pente Estendido', 1250], ['Rajada Perfurante', 3000], ['Frenesi de Combate', 6200]]
};

function openHero(name) {
    const h = heroByName(name); if (!h) return;
    if (typeof window.cdlTrack === 'function') window.cdlTrack('heroi_abrir');
    heroCurrent = h;
    if (!stats.heroesSeen.includes(name)) { stats.heroesSeen.push(name); saveStats(); }
    heroTab = 'visao';
    renderHeroModal();
    openOverlay($('#heroModal'));
}

function miniHero(h) {
    return `<a class="hp-rel" href="#" data-hero-link="${esc(h.name)}">
        <img src="assets/heroes/${h.file}" alt="" onerror="socorroImagem(this)">
        <span>${esc(h.name)}</span><span class="tag">${esc(h.role)}</span></a>`;
}

function renderHeroModal() {
    const h = heroCurrent;
    const n = PLAYABLE.length;
    const strong = [3, 7, 11].map(k => PLAYABLE[(h.idx + k) % n]).filter(Boolean);
    const weak = [5, 9, 14].map(k => PLAYABLE[(h.idx + k) % n]).filter(Boolean);
    const rel = HEROES.filter(x => x.role === h.role && x.name !== h.name).slice(0, 4);
    const preset = h.role === 'Tanque' ? 'Tanque' : (h.role === 'Suporte' || h.role === 'Controle') ? (h.role === 'Controle' ? 'Controle' : 'Suporte') : h.role === 'Carry' ? 'Carry' : 'Assassino';
    const pick = BUILD_PRESETS[preset] || BUILD_PRESETS.Assassino;

    // ---- dados reais do jogo para este herói ----
    const g = dadosJogo();
    const apiId = (g && g.ids) ? g.ids[h.name] : null;
    const chave = apiId == null ? null : String(apiId);
    const buildsReais = (g && g.builds && chave) ? g.builds[chave] : null;
    const contReais = (g && g.contadores && chave) ? g.contadores[chave] : null;
    const banRate = (g && g.ban && chave) ? g.ban[chave] : null;
    const banPos = (g && g.banPos && chave) ? g.banPos[chave] : null;

    const bar = (label, val, max, unit = '', txt = null) =>
        `<div class="statline">${label}: <b>${txt != null ? txt : val + unit}</b></div><div class="bar"><i style="width:${Math.max(4, Math.min(100, val / max * 100))}%"></i></div>`;

    const tabVisao = h.soon
        ? `<p>${esc(h.desc)}</p><div class="hp-tags" style="justify-content:flex-start;margin-top:14px"><span class="tag vio">Em breve</span></div>
           <p style="margin-top:14px;color:var(--text-soft)">Estatísticas, habilidades e builds entram aqui depois do lançamento.</p>`
        : `<p>${esc(h.desc)}</p>
           <div class="hp-tags" style="justify-content:flex-start;margin:14px 0">
             <span class="tag">${esc(h.role)}</span>
             ${h.arch !== '—' ? `<span class="tag vio">${esc(h.arch)}</span>` : ''}
             <span class="tag cy">Aprender: ${DIFF_LABEL[h.diff]}</span>
             <span class="tag cy">Masterizar: ${DIFF_LABEL[h.dominio || h.diff]}</span>
             <span class="tag ${tierClass(h.tier)}">Tier ${h.tier}</span>
           </div>
           <h2 class="pform-sec" style="margin-top:20px">Atributos base</h2>
           ${bar('Vida', h.hp, 1000)}
           ${bar('Velocidade', h.spd, 10, ' m/s')}
           <h2 class="pform-sec" style="margin-top:20px">${h.real ? 'Estatísticas reais' : 'Estatísticas (exemplo)'}</h2>
           ${bar('Win rate', +h.win, 70, '%')}
           ${bar('Pick rate', +h.pick, 20, '%', pickTxt(h.pick))}
           ${h.real ? bar('KDA', +h.kda, 5, '') : ''}
           ${banRate != null ? `<div class="statline">Taxa de banimento: <b>${banRate}%</b> <span class="txt-faint">${banPos ? '(' + banPos + 'º mais banido do jogo)' : ''}</span></div>` : ''}
           ${h.real
                ? `<p class="stat-fonte"><i class="fa-solid fa-chart-simple"></i> ${money(h.partidas)} partidas analisadas · ${h.posicao}º melhor win rate do jogo. Fonte: deadlock-api.com</p>`
                : ''}
           ${h.real && serieHistorico(h.name) ? `<h2 class="pform-sec" style="margin-top:22px">Histórico de win rate</h2>${sparklineHTML(h.name)}` : ''}
           ${topJogadoresHTML(h)}`;

    const tabHab = h.soon
        ? '<p style="color:var(--text-soft)">Habilidades disponíveis após o lançamento.</p>'
        : `<p class="sec-note">Nomes traduzidos para o português — o nome original em inglês aparece em cinza embaixo. Recargas sujeitas a mudanças.</p>`
          + h.skills.map(s => {
              const temEn = s.name_en && s.name_en !== s.name;
              return `<div class="skill"><div class="k">${esc(s.key)}</div><div style="flex:1">
               <div class="sname"><b>${esc(s.name)}</b>
                 ${temEn ? `<span class="s-en">${esc(s.name_en)}</span>` : ''}
                 ${s.key === '★' ? '<span class="tag acc">Suprema</span>' : ''}
                 ${s.passive ? '<span class="tag">Passiva</span>' : ''}
                 ${s.cd != null ? `<span class="tag cy">Recarga ${s.cd}s</span>` : ''}
               </div>
               <div class="sdesc">${esc(s.desc)}</div></div></div>`;
          }).join('');

    const buildItemHTML = id => {
        const it = itemDe(id);
        if (!it) return '';
        return `<button type="button" class="build-item" data-item="${esc(id)}" title="${esc(it.n)}${it.c ? ' — ' + money(it.c) + ' almas' : ''}">
            ${it.i ? `<img src="${esc(it.i)}" alt="" loading="lazy" onerror="socorroImagem(this)">` : ''}
            <em>${esc(it.n)}</em></button>`;
    };
    const tabBuild = h.soon
        ? '<p style="color:var(--text-soft)">Sugestões de build após o lançamento.</p>'
        : (buildsReais && buildsReais.length)
            ? `<p class="sec-note">As ${buildsReais.length} builds mais usadas por quem joga de ${esc(h.name)}, com o win rate real de cada uma. Clique em um item para ver os detalhes.</p>`
              + buildsReais.map((b, i) => `<div class="build-card">
                  <div class="build-head">
                      <b>${i === 0 ? '🏆 ' : ''}${esc(b.n)}</b>
                      <span class="build-wr">${b.win}% de vitória</span>
                  </div>
                  <small>${money(b.m)} partidas registradas com esta build</small>
                  <div class="build-itens">${b.i.map(buildItemHTML).join('')}</div>
              </div>`).join('')
              + `<p class="stat-fonte"><i class="fa-solid fa-screwdriver-wrench"></i> Builds publicadas pela comunidade dentro do próprio jogo. Fonte: deadlock-api.com</p>`
            : `<p class="sec-note">Ainda não temos builds reais deste herói. Sugestão de exemplo:</p>`
              + pick.map(([nm, cost]) => `<div class="item-row"><span>${esc(nm)}</span><span class="cost">${money(cost)}</span></div>`).join('');

    const contadorHTML = ([inimigoId, win, partidas], ruim) => {
        const outro = heroiPorApiId(inimigoId);
        if (!outro) return '';
        return `<a class="hp-rel contador" href="#" data-hero-link="${esc(outro.name)}" title="${money(partidas)} partidas contra ${esc(outro.name)}">
            <img src="assets/heroes/${esc(outro.file)}" alt="" onerror="socorroImagem(this)">
            <span>${esc(outro.name)}</span><span class="tag ${ruim ? 'vio' : 'cy'}">${win}%</span></a>`;
    };
    const tabMatch = h.soon
        ? '<p style="color:var(--text-soft)">Confrontos disponíveis após o lançamento.</p>'
        : (contReais && (contReais.bons.length || contReais.ruins.length))
            ? `<div class="matchup">
                 <div><h2 class="pform-sec">Vai bem contra</h2>${contReais.bons.map(c => contadorHTML(c, false)).join('') || '<p class="muted-txt">Sem dados suficientes.</p>'}</div>
                 <div><h2 class="pform-sec">Sofre contra</h2>${contReais.ruins.map(c => contadorHTML(c, true)).join('') || '<p class="muted-txt">Sem dados suficientes.</p>'}</div>
               </div>
               <p class="stat-fonte"><i class="fa-solid fa-chart-simple"></i> Win rate real de ${esc(h.name)} contra cada inimigo, com no mínimo 400 partidas. Fonte: deadlock-api.com</p>`
            : `<div class="matchup">
                 <div><h2 class="pform-sec">Vai bem contra</h2>${strong.map(miniHero).join('')}</div>
                 <div><h2 class="pform-sec">Sofre contra</h2>${weak.map(miniHero).join('')}</div>
               </div>
               <p style="color:var(--text-faint);font-size:12.5px;margin-top:12px">Ainda não temos confrontos reais deste herói.</p>`;

    const body = { visao: tabVisao, hab: tabHab, build: tabBuild, match: tabMatch }[heroTab];

    $('#heroModalBox').innerHTML = `
        <button class="modal-close" data-close="heroModal" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
        <div class="hp">
            <aside class="hp-side">
                <div class="hp-pen">${pennant(h, 190)}</div>
                <h1>${esc(h.name)}</h1>
                <p class="hp-role">${h.soon ? 'Em breve' : esc(h.role) + (h.arch !== '—' ? ' · ' + esc(h.arch) : '')}</p>
                <div class="hp-tags">
                    ${h.soon ? '' : `<span class="tag ${tierClass(h.tier)}">Tier ${h.tier}</span><span class="tag cy">Aprender: ${DIFF_LABEL[h.diff]}</span><span class="tag cy">Masterizar: ${DIFF_LABEL[h.dominio || h.diff]}</span>`}
                </div>
                <button class="btn ${favs.includes(h.name) ? 'btn-lime' : 'btn-dark'} btn-block" data-favtoggle="${esc(h.name)}">
                    ${favs.includes(h.name) ? '★ Favorito' : '☆ Favoritar'}
                </button>
                ${h.soon ? '' : `<a class="btn btn-dark btn-block" href="heroi/${esc(slugJS(h.name))}.html" style="margin-top:8px"><i class="fa-solid fa-up-right-from-square"></i> Página completa</a>`}
                ${h.soon ? '' : `<button type="button" class="btn btn-dark btn-block" id="hShare" style="margin-top:8px"><i class="fa-solid fa-share-nodes"></i> Compartilhar</button>`}
                ${h.soon ? '' : `<button type="button" class="btn btn-dark btn-block" id="hCartao" style="margin-top:8px"><i class="fa-solid fa-image"></i> Baixar cartão</button>`}
                ${rel.length ? `<div class="hp-parecidos"><small>PARECIDOS</small>${rel.map(miniHero).join('')}</div>` : ''}
            </aside>
            <section>
                <div class="htabs">
                    ${[['visao', 'Visão geral'], ['hab', 'Habilidades'], ['build', 'Build'], ['match', 'Confrontos']]
            .map(([k, l]) => `<button data-tab="${k}" class="${heroTab === k ? 'on' : ''}">${l}</button>`).join('')}
                </div>
                <div>${body}</div>
            </section>
        </div>`;

    // bindings do modal
    $$('#heroModalBox [data-tab]').forEach(b => b.addEventListener('click', () => { heroTab = b.dataset.tab; renderHeroModal(); }));
    const ft = $('#heroModalBox [data-favtoggle]');
    if (ft) ft.addEventListener('click', () => { toggleFav(ft.dataset.favtoggle); renderHeroModal(); });
    const hs = $('#heroModalBox #hShare');
    if (hs) hs.addEventListener('click', () => compartilhar({
        title: h.name + ' — Central Deadlock',
        text: `${h.name} (${h.role}): números reais, habilidades e as builds mais usadas.`,
        url: new URL('heroi/' + slugJS(h.name) + '.html', location.href).href
    }));
    const hc = $('#heroModalBox #hCartao');
    if (hc) hc.addEventListener('click', () => abrirCartao(h.name));
    $$('#heroModalBox [data-hero-link]').forEach(a => a.addEventListener('click', (e) => { e.preventDefault(); openHero(a.dataset.heroLink); }));
}

/* ================= notícias automáticas (Steam) =================
   O arquivo data/steam-news.js é gerado pelo script tools/update-news.py
   (ou pelo GitHub Actions, todo dia). Se ele não existir, o site usa as
   notícias fixas do array NEWS acima. */
const STEAM_POOL = ['McGinnis.webp', 'Vindicta.webp', 'Kelvin.webp', 'Holliday.webp', 'Shiv.webp',
    'Abrams.webp', 'Pocket.webp', 'Ivy.webp', 'Sinclair.webp', 'Vyper.webp'];

function steamHeroImg(texto, i) {
    const t = ' ' + String(texto || '').toLowerCase() + ' ';
    const nomes = HEROES.map(h => h.name).sort((a, b) => b.length - a.length);
    for (const nome of nomes) {
        const alvo = nome.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp('\\b' + alvo + '\\b').test(t)) return heroByName(nome).file;
        const curto = alvo.split(/\s+/)[0];
        if (curto.length >= 4 && new RegExp('\\b' + curto + '\\b').test(t)) return heroByName(nome).file;
    }
    return STEAM_POOL[i % STEAM_POOL.length];
}

function buildSteamArticles() {
    const pack = window.STEAM_NEWS;
    if (!pack || !Array.isArray(pack.items) || !pack.items.length) return [];
    return pack.items.map((n, i) => ({
        id: n.id,
        cat: n.cat || 'Steam',
        title: n.title,
        titlePT: n.title_pt || '',       // título traduzido (tools/update-news.py)
        descPT: n.desc_pt || '',         // resumo traduzido
        imgHero: steamHeroImg(n.title + ' ' + (n.lines || []).slice(0, 6).join(' '), i),
        imgSteam: n.image || '',         // imagem oficial publicada pela Valve
        date: n.date,
        ts: Number(n.ts) || 0,           // data de publicação em segundos (data real)
        desc: n.desc,
        body: (n.lines || []).slice(0, 80),
        bodyPT: (n.lines_pt || []).slice(0, 80),   // texto completo traduzido
        url: n.url,
        patch: !!n.patch,
        steam: true
    }));
}

/* imagem de um card de notícia: usa a oficial da Valve quando existe e,
   se ela falhar, cai para a arte do herói citado na notícia. */
function cardImg(a, cls = '') {
    const reserva = 'assets/heroes/' + (a.imgHero || a.img);
    const src = a.imgSteam || reserva;
    return `<img src="${esc(src)}" alt=""${cls ? ` class="${cls}"` : ''} loading="lazy" onerror="this.onerror=null;this.src='${reserva}'">`;
}

/* título do card: em português quando a tradução existir */
function tituloPT(a) { return a.titlePT || a.title; }

/* card de notícia (usado na Home e na aba Notícias)
   O título é um link de verdade para a página da notícia — assim o Google
   encontra o conteúdo. Clicando, o site abre a janela bonita no lugar. */
function newsCardHTML(a) {
    const pt = !!a.titlePT;
    return `<article class="news-card" data-article="${a.id}">
        ${cardImg(a)}
        <div class="news-body">
            <span class="news-cat">${esc(a.cat)}${pt ? ' <span class="pt-tag" title="Traduzido automaticamente do inglês"><i class="fa-solid fa-language"></i> PT</span>' : ''}</span>
            <h3 class="news-title"><a href="noticia/${esc(a.id)}.html">${esc(tituloPT(a))}</a></h3>
            <p class="news-desc">${esc(a.descPT || a.desc)}</p>
            <span class="news-date">${esc(a.date)}</span>
            <span class="news-more">Ler matéria <i class="fa-solid fa-arrow-right"></i></span>
        </div>
    </article>`;
}

const STEAM_ARTICLES = buildSteamArticles();

/* ================= guias (um cartão para cada herói) =================
   A lista vem do data/guias.js (gerado sozinho). Aqui só montamos os
   cartões e deixamos filtrar por nome, papel ou tier — são 43 guias. */
let guiaPapel = 'Todos';

/* Cartão usado pelos Guias e pelas Builds (mesma cara, muda só a etiqueta). */
function cartaoHeroiHTML(a, rotulo, extra = '') {
    const titulo = a.heroPage
        ? `<a href="${esc(a.heroPage)}">${esc(a.title)}</a>`
        : esc(a.title);
    const tier = a.tier ? `<em class="guia-tier t-${esc(String(a.tier).toLowerCase())}" title="Tier de hoje, calculada com partidas de verdade">${esc(a.tier)}</em>` : '';
    return `<article class="guide-card" data-article="${a.id}">
        <div class="guide-head"><img src="assets/heroes/${esc(a.img)}" alt="" loading="lazy"><span>${esc(a.cat)}</span>${tier}</div>
        <h3 class="news-title">${titulo}</h3>
        <p class="news-desc">${esc(a.desc)}</p>
        <span class="news-more">${rotulo} <i class="fa-solid fa-arrow-right"></i></span>
        ${extra}
    </article>`;
}

function guiaCardHTML(a) { return cartaoHeroiHTML(a, 'Ler guia'); }

function guiasFiltrados() {
    const campo = $('#guiasBusca');
    const termo = semAcento(campo ? campo.value.trim() : '');
    return GUIDES.filter(a => {
        if (guiaPapel !== 'Todos' && a.role !== guiaPapel) return false;
        if (!termo) return true;
        return semAcento(a.title).indexOf(termo) >= 0
            || semAcento(a.role).indexOf(termo) >= 0
            || semAcento(a.tier).indexOf(termo) >= 0;
    });
}

function pintarGuias() {
    const grade = $('#guidesGrid');
    if (!grade) return;
    const lista = guiasFiltrados();
    grade.innerHTML = lista.length
        ? lista.map(a => guiaCardHTML(a)).join('')
        : '<p class="items-count">Nenhum guia encontrado com esse filtro. Tente o nome do herói.</p>';
    const contador = $('#guiasCount');
    if (contador) {
        contador.textContent = (lista.length === GUIDES.length)
            ? `${GUIDES.length} guias — um para cada herói, com números reais`
            : `${lista.length} de ${GUIDES.length} guias`;
    }
}

function initGuias() {
    const campo = $('#guiasBusca');
    const caixa = $('#guiasPapeis');
    if (caixa) {
        const papeis = ['Todos'].concat([...new Set(GUIDES.map(a => a.role).filter(Boolean))]);
        caixa.innerHTML = papeis.map(p => `<button type="button" class="pill ${p === 'Todos' ? 'on' : ''}" data-guiapapel="${esc(p)}">${esc(p)}</button>`).join('');
        caixa.addEventListener('click', (ev) => {
            const b = ev.target.closest('[data-guiapapel]');
            if (!b) return;
            guiaPapel = b.dataset.guiapapel;
            $$('[data-guiapapel]', caixa).forEach(x => x.classList.toggle('on', x === b));
            pintarGuias();
        });
    }
    if (campo) campo.addEventListener('input', pintarGuias);
    pintarGuias();
}

/* ================= builds (as mais usadas de cada herói) =================
   A lista vem do data/builds.js (gerado sozinho com os dados das partidas).
   Aqui só montamos os cartões e deixamos filtrar por nome, papel ou tier. */
let buildPapel = 'Todos';

function buildCardHTML(a) {
    const salva = savedBuildsNormalizado(profile.savedBuilds).includes(a.id);
    return cartaoHeroiHTML(a, 'Ver build', `<button type="button" class="guide-save ${salva ? 'on' : ''}" data-save-build="${esc(a.id)}"><i class="fa-solid fa-bookmark"></i> ${salva ? 'Salva no perfil' : 'Salvar no perfil'}</button>`);
}

function buildsFiltrados() {
    const campo = $('#buildsBusca');
    const termo = semAcento(campo ? campo.value.trim() : '');
    return BUILDS.filter(a => {
        if (buildPapel !== 'Todos' && a.role !== buildPapel) return false;
        if (!termo) return true;
        return semAcento(a.title).indexOf(termo) >= 0
            || semAcento(a.role).indexOf(termo) >= 0
            || semAcento(a.tier).indexOf(termo) >= 0;
    });
}

function pintarBuilds() {
    const grade = $('#buildsGrid');
    if (!grade) return;
    const lista = buildsFiltrados();
    grade.innerHTML = lista.length
        ? lista.map(a => buildCardHTML(a)).join('')
        : '<p class="items-count">Nenhuma build encontrada com esse filtro. Tente o nome do herói.</p>';
    const contador = $('#buildsCount');
    if (contador) {
        contador.textContent = (lista.length === BUILDS.length)
            ? `${BUILDS.length} heróis com as builds mais usadas nas partidas`
            : `${lista.length} de ${BUILDS.length} heróis`;
    }
}

function initBuilds() {
    const campo = $('#buildsBusca');
    const caixa = $('#buildsPapeis');
    if (caixa) {
        const papeis = ['Todos'].concat([...new Set(BUILDS.map(a => a.role).filter(Boolean))]);
        caixa.innerHTML = papeis.map(p => `<button type="button" class="pill ${p === 'Todos' ? 'on' : ''}" data-buildpapel="${esc(p)}">${esc(p)}</button>`).join('');
        caixa.addEventListener('click', (ev) => {
            const b = ev.target.closest('[data-buildpapel]');
            if (!b) return;
            buildPapel = b.dataset.buildpapel;
            $$('[data-buildpapel]', caixa).forEach(x => x.classList.toggle('on', x === b));
            pintarBuilds();
        });
    }
    if (campo) campo.addEventListener('input', pintarBuilds);
    pintarBuilds();
}

/* ================= criador de builds (link compartilhável) =================
   A pessoa escolhe o herói e até 6 itens e o próprio link vira a build:
   ?build={"h":"Abrams","i":[123,...],"n":"Minha build"}. Não precisa de
   conta, banco de dados nem servidor - o link é a build inteira. */
const BC_MAX = 6;
const BC_CATS = [['todos', 'Todos'], ['weapon', 'Arma'], ['vitality', 'Vitalidade'], ['spirit', 'Espírito']];
let bcEstado = null;

function bcHeroi(nome) {
    return PLAYABLE.find(h => h.name === nome) || null;
}

function bcItensDisponiveis() {
    const g = dadosJogo();
    if (!g || !g.itens) return [];
    return Object.entries(g.itens)
        .filter(([, it]) => it && Number(it.t) >= 1 && Number(it.t) <= 4 && Number(it.c) < 9999)
        .map(([id, it]) => ({ id, ...it }));
}

function bcNovoEstado(extra) {
    return Object.assign({
        hero: '', itens: Array(BC_MAX).fill(''), nome: '',
        slot: 0, cat: 'todos', busca: '', compartilhada: false
    }, extra || {});
}

function bcAbrir(dados) {
    if (typeof window.cdlTrack === 'function') {
        window.cdlTrack('build_abrir', { compartilhada: !!(dados && dados.compartilhada) });
    }
    bcEstado = bcNovoEstado(dados);
    if (!bcHeroi(bcEstado.hero)) {
        const preferidos = [].concat(profile.mains || [], favs || []);
        bcEstado.hero = preferidos.find(nome => bcHeroi(nome)) || '';
    }
    const originais = Array.isArray(bcEstado.itens) ? bcEstado.itens : [];
    bcEstado.itens = Array.from({ length: BC_MAX }, (_, i) => {
        const id = originais[i];
        return id && itemDe(id) ? String(id) : '';
    });
    /* item repetido não existe no jogo: mantém só o primeiro */
    const vistos = new Set();
    bcEstado.itens = bcEstado.itens.map(id => {
        if (!id || vistos.has(id)) return '';
        vistos.add(id);
        return id;
    });
    bcEstado.slot = bcEstado.itens.findIndex(x => !x);
    if (bcEstado.slot < 0) bcEstado.slot = 0;
    bcRender();
    openOverlay($('#buildModal'));
    const foco = $('#bcHero') || $('#buildModal [data-close]');
    if (foco) foco.focus();
}

function bcRender() {
    const caixa = $('#buildModalBox');
    if (!caixa) return;

    const hero = bcHeroi(bcEstado.hero);
    const heroImg = hero ? `assets/heroes/${esc(hero.file)}` : '';
    const heroNome = hero ? esc(hero.name) : 'Escolha um herói';
    const heroPapel = hero ? esc(hero.role || '') : 'A build começa por ele';

    caixa.innerHTML = `
        <button class="modal-close" data-close="buildModal" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
        <div class="bc-head">
            <span class="bc-kicker"><i class="fa-solid fa-hammer"></i> Criador de build</span>
            <h2 class="modal-title" id="bcTitle">Monte sua build</h2>
            <p class="modal-text">Escolha o herói e até ${BC_MAX} itens. O link guarda a build no próprio endereço — sem conta e sem servidor.</p>
        </div>
        ${bcEstado.compartilhada ? '<div class="bc-note"><i class="fa-solid fa-link"></i> Build compartilhada. Edite à vontade ou copie o link para mandar para alguém.</div>' : ''}
        <div class="bc-grid">
            <div class="bc-col">
                <div class="bc-hero">
                    ${hero ? `<img src="${heroImg}" alt="">` : '<span class="bc-hero-vazio"><i class="fa-solid fa-user"></i></span>'}
                    <div><b>${heroNome}</b><span>${heroPapel}</span></div>
                </div>
                <label class="field">Herói
                    <select id="bcHero" aria-label="Herói da build">
                        <option value="">Escolha o herói...</option>
                        ${PLAYABLE.map(h => `<option value="${esc(h.name)}" ${h.name === bcEstado.hero ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}
                    </select>
                </label>
                <label class="field">Nome da build (opcional)
                    <input type="text" id="bcNome" maxlength="60" value="${esc(bcEstado.nome)}" placeholder="Ex.: Minha build de Abrams" autocomplete="off">
                </label>
                <div class="bc-slots" id="bcSlots" role="group" aria-label="Itens da build"></div>
                <p class="bc-total" id="bcTotal" aria-live="polite"></p>
            </div>
            <div class="bc-col bc-picker">
                <div class="search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" id="bcBusca" value="${esc(bcEstado.busca)}" placeholder="Buscar item pelo nome..." autocomplete="off" aria-label="Buscar item"></div>
                <div class="roles-row bc-cats" id="bcCats">
                    ${BC_CATS.map(([chave, rotulo]) => `<button type="button" class="pill ${chave === bcEstado.cat ? 'on' : ''}" data-bc-cat="${chave}">${rotulo}</button>`).join('')}
                </div>
                <p class="bc-count" id="bcItensCount"></p>
                <div class="bc-items" id="bcItens"></div>
            </div>
        </div>
        <div class="bc-foot">
            <label class="field bc-link-field">Link da build
                <input type="text" id="bcLink" readonly aria-label="Link da build">
            </label>
            <div class="bc-actions">
                <button type="button" class="btn btn-dark" data-bc-limpar><i class="fa-solid fa-eraser"></i> Limpar</button>
                <button type="button" class="btn btn-lime" data-bc-copiar><i class="fa-solid fa-link"></i> Copiar link</button>
            </div>
        </div>`;

    const sel = $('#bcHero');
    if (sel) sel.addEventListener('change', () => {
        bcEstado.hero = sel.value;
        bcRender();
        const novo = $('#bcHero');
        if (novo) novo.focus();
    });

    const nome = $('#bcNome');
    if (nome) nome.addEventListener('input', () => { bcEstado.nome = nome.value; bcAtualizarLink(); });

    const busca = $('#bcBusca');
    if (busca) busca.addEventListener('input', () => { bcEstado.busca = busca.value; bcPintarItens(); });

    bcPintarTudo();
}

function bcPintarSlots() {
    const caixa = $('#bcSlots');
    if (!caixa) return;

    caixa.innerHTML = bcEstado.itens.map((id, i) => {
        const item = id ? itemDe(id) : null;
        const ativo = i === bcEstado.slot ? ' ativo' : '';
        if (!item) {
            return `<div class="bc-slot vazio${ativo}">
                <button type="button" class="bc-slot-btn" data-bc-slot="${i}">
                    <span class="sr-only">Escolher o item </span>
                    <span class="bc-num">${i + 1}</span>
                    <span class="bc-plus"><i class="fa-solid fa-plus"></i></span>
                    <small>Escolher</small>
                </button>
            </div>`;
        }
        return `<div class="bc-slot cheio${ativo}">
            <button type="button" class="bc-slot-btn" data-bc-slot="${i}">
                <span class="sr-only">Trocar </span>
                <span class="bc-num">${i + 1}</span>
                ${item.i ? `<img src="${esc(item.i)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : ''}
                <b>${esc(item.n)}</b>
                <small>${item.c ? money(item.c) : 'grátis'}</small>
            </button>
            <button type="button" class="bc-x" data-bc-remove="${i}" aria-label="Remover ${esc(item.n)}"><i class="fa-solid fa-xmark"></i></button>
        </div>`;
    }).join('');

    const total = bcEstado.itens.reduce((soma, id) => {
        const item = id ? itemDe(id) : null;
        return soma + (item && item.c ? item.c : 0);
    }, 0);
    const qtd = bcEstado.itens.filter(Boolean).length;
    const totalCaixa = $('#bcTotal');
    if (totalCaixa) totalCaixa.innerHTML = `<b>${qtd}</b> de ${BC_MAX} itens · <b>${money(total)}</b> almas`;
}

function bcPintarItens() {
    const caixa = $('#bcItens');
    if (!caixa) return;

    const termo = semAcento(bcEstado.busca || '');
    const selecionados = new Set(bcEstado.itens.filter(Boolean));
    let lista = bcItensDisponiveis().filter(item => !selecionados.has(item.id));
    if (bcEstado.cat !== 'todos') lista = lista.filter(item => item.s === bcEstado.cat);
    if (termo) lista = lista.filter(item => semAcento(`${item.n} ${item.en || ''} ${item.d || ''}`).includes(termo));
    lista.sort((a, b) => (a.t - b.t) || (a.c - b.c) || a.n.localeCompare(b.n, 'pt'));

    caixa.innerHTML = lista.length
        ? lista.map(item => `<button type="button" class="bc-item" data-bc-item="${esc(item.id)}" title="${esc(item.n)}">
            ${item.i ? `<img src="${esc(item.i)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : '<span class="bc-item-ico"><i class="fa-solid fa-gem"></i></span>'}
            <span class="bc-item-txt"><b>${esc(item.n)}</b><small>${ITEM_TIPO_NOME[item.s] || ''} · Tier ${item.t}</small></span>
            <span class="bc-item-cost">${item.c ? money(item.c) : 'grátis'}</span>
        </button>`).join('')
        : '<p class="bc-vazio">Nenhum item encontrado. Tente outro nome.</p>';

    const contador = $('#bcItensCount');
    if (contador) contador.textContent = lista.length === 1 ? '1 item disponível' : `${lista.length} itens disponíveis`;
}

function bcPintarCategorias() {
    $$('#bcCats [data-bc-cat]').forEach(botao => {
        botao.classList.toggle('on', botao.dataset.bcCat === bcEstado.cat);
    });
}

function bcLinkAtual() {
    const itens = bcEstado.itens.filter(Boolean);
    if (!bcEstado.hero || !itens.length) return '';
    const dados = { h: bcEstado.hero, i: itens };
    const nome = (bcEstado.nome || '').trim();
    if (nome) dados.n = nome.slice(0, 60);
    const base = location.href.split('#')[0].split('?')[0].replace(/index\.html$/, '');
    return base + '?build=' + encodeURIComponent(JSON.stringify(dados)) + '#builds';
}

function bcAtualizarLink() {
    const campo = $('#bcLink');
    if (!campo) return;
    const link = bcLinkAtual();
    campo.value = link;
    campo.placeholder = link ? '' : 'Escolha o herói e pelo menos 1 item...';
}

function bcPintarTudo() {
    bcPintarSlots();
    bcPintarItens();
    bcPintarCategorias();
    bcAtualizarLink();
}

function bcAdicionar(id) {
    const item = itemDe(id);
    if (!item) return;
    const alvo = bcEstado.slot;
    const existente = bcEstado.itens.indexOf(String(id));
    if (existente >= 0) {
        bcEstado.slot = existente;
        bcPintarSlots();
        showToast('Esse item já está na build.', 'error');
        return;
    }
    bcEstado.itens[alvo] = String(id);
    const depois = bcEstado.itens.findIndex((x, i) => i > alvo && !x);
    const qualquer = bcEstado.itens.findIndex(x => !x);
    bcEstado.slot = depois >= 0 ? depois : (qualquer >= 0 ? qualquer : alvo);
    bcPintarTudo();
}

function bcRemover(indice) {
    if (indice < 0 || indice >= BC_MAX) return;
    bcEstado.itens[indice] = '';
    bcEstado.slot = indice;
    bcPintarTudo();
}

function bcLimpar() {
    bcEstado.itens = Array(BC_MAX).fill('');
    bcEstado.slot = 0;
    bcEstado.nome = '';
    const nome = $('#bcNome');
    if (nome) nome.value = '';
    bcPintarTudo();
    showToast('Build limpa. Escolha os itens de novo.');
}

function bcCopiar() {
    const link = bcLinkAtual();
    if (!link) {
        showToast('Escolha o herói e pelo menos 1 item para gerar o link.', 'error');
        return;
    }
    const campo = $('#bcLink');
    const feito = () => {
        if (campo) { campo.focus(); campo.select(); }
        if (typeof window.cdlTrack === 'function') window.cdlTrack('build_copiar');
        showToast('Link copiado! Cole no Discord ou no WhatsApp.');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(feito).catch(() => {
            if (campo) { campo.focus(); campo.select(); }
            try { document.execCommand('copy'); feito(); }
            catch (e) { showToast('Copie o link no campo abaixo.', 'error'); }
        });
        return;
    }
    if (campo) { campo.focus(); campo.select(); }
    try { document.execCommand('copy'); feito(); }
    catch (e) { showToast('Copie o link no campo abaixo.', 'error'); }
}

function bcLerDaURL() {
    let bruto = '';
    try { bruto = new URLSearchParams(location.search).get('build') || ''; } catch (e) { return null; }
    if (!bruto) return null;
    let dados = null;
    try { dados = JSON.parse(bruto); } catch (e) { return null; }
    if (!dados || typeof dados !== 'object') return null;
    const hero = typeof dados.h === 'string' ? dados.h : '';
    if (!bcHeroi(hero)) return null;
    const vistos = new Set();
    const itens = (Array.isArray(dados.i) ? dados.i : []).map(String).filter(id => {
        if (!itemDe(id) || vistos.has(id)) return false;
        vistos.add(id);
        return true;
    }).slice(0, BC_MAX);
    return {
        hero,
        itens,
        nome: typeof dados.n === 'string' ? dados.n.slice(0, 60) : '',
        compartilhada: true
    };
}

function initBuildCreator() {
    const modal = $('#buildModal');
    if (!modal) return;

    document.addEventListener('click', (e) => {
        const botao = e.target.closest('[data-act="criar-build"]');
        if (!botao) return;
        e.preventDefault();
        bcAbrir(null);
    });

    modal.addEventListener('click', (e) => {
        const remover = e.target.closest('[data-bc-remove]');
        if (remover) {
            e.preventDefault();
            e.stopPropagation();
            bcRemover(Number(remover.dataset.bcRemove));
            return;
        }
        const item = e.target.closest('[data-bc-item]');
        if (item) { e.preventDefault(); bcAdicionar(item.dataset.bcItem); return; }
        const slot = e.target.closest('[data-bc-slot]');
        if (slot) {
            e.preventDefault();
            bcEstado.slot = Number(slot.dataset.bcSlot);
            bcPintarSlots();
            const busca = $('#bcBusca');
            if (busca) busca.focus();
            return;
        }
        const categoria = e.target.closest('[data-bc-cat]');
        if (categoria) {
            bcEstado.cat = categoria.dataset.bcCat;
            bcPintarItens();
            bcPintarCategorias();
            return;
        }
        if (e.target.closest('[data-bc-copiar]')) { e.preventDefault(); bcCopiar(); return; }
        if (e.target.closest('[data-bc-limpar]')) { e.preventDefault(); bcLimpar(); }
    });

    const compartilhada = bcLerDaURL();
    if (compartilhada) {
        showSection('builds');
        bcAbrir(compartilhada);
    } else if (new URLSearchParams(location.search).has('build')) {
        showToast('Não consegui abrir essa build. O link pode estar incompleto.', 'error');
    }
}

/* ================= conteúdos clicáveis ================= */
function initContents() {
    const cardHTML = (a, type) => {
        if (type === 'guide' || type === 'build') {
            const label = type === 'build' ? 'Ver build' : 'Ler guia';
            return `<article class="guide-card" data-article="${a.id}">
                <div class="guide-head"><img src="assets/heroes/${a.img}" alt=""><span>${esc(a.cat)}</span></div>
                <h3 class="news-title">${esc(a.title)}</h3>
                <p class="news-desc">${esc(a.desc)}</p>
                <span class="news-more">${label} <i class="fa-solid fa-arrow-right"></i></span>
            </article>`;
        }
        return newsCardHTML(a);
    };

    // ---- atalhos para as ferramentas reais do site ----
    // Nada de artigo inventado: aqui só existem caminhos para o que o site
    // tem de verdade (comparador, itens, mira, glossário, esports, ranking).
    const atalhos = [
        { goto: 'comparar', icone: 'fa-right-left', titulo: 'Comparar heróis', desc: 'Escolha dois heróis e veja as diferenças lado a lado.' },
        { goto: 'itens', icone: 'fa-gem', titulo: 'Itens do jogo', desc: 'Preço e efeito reais de todos os itens da loja.' },
        { goto: 'mira', icone: 'fa-crosshairs', titulo: 'Minha Mira', desc: 'Cole o seu código DL. e veja a mira desenhada na hora.' },
        { goto: 'glossario', icone: 'fa-list', titulo: 'Glossário', desc: 'Os termos do jogo explicados em português.' },
        { goto: 'esports', icone: 'fa-trophy', titulo: 'Esports', desc: 'Os torneios de Deadlock e quem está ganhando.' },
        { goto: 'ranking', icone: 'fa-ranking-star', titulo: 'Ranking', desc: 'Os melhores jogadores de cada região, direto do jogo.' }
    ];
    const gradeHome = $('#homeGrid');
    if (gradeHome) {
        gradeHome.innerHTML = atalhos.map(a => `<button type="button" class="atalho-card" data-goto="${a.goto}">
            <span class="atalho-ico"><i class="fa-solid ${a.icone}"></i></span>
            <span class="news-title">${esc(a.titulo)}</span>
            <span class="news-desc">${esc(a.desc)}</span>
            <span class="news-more">Abrir <i class="fa-solid fa-arrow-right"></i></span>
        </button>`).join('');
    }
    const listaNoticias = STEAM_ARTICLES.length ? STEAM_ARTICLES : NEWS;
    $('#newsGrid').innerHTML = listaNoticias.map(a => cardHTML(a, 'news')).join('');
    initGuias();                       // guias: um cartão para cada herói + filtro
    initBuilds();                      // builds: as mais usadas de cada herói + filtro

    // aviso de "atualizado em" quando as notícias vêm da Steam
    const sub = $('#newsSub');
    if (sub) {
        sub.innerHTML = STEAM_ARTICLES.length
            ? `As últimas notícias oficiais do Deadlock, direto da Steam — <b>traduzidas para português</b>. Clique para ler.
               <span class="news-sub-note"><i class="fa-solid fa-rotate"></i> Atualizado em <b>${esc((window.STEAM_NEWS || {}).updated || '')}</b> · tradução automática · texto original da Valve (em inglês)</span>`
            : 'As últimas novidades sobre Deadlock. Clique para ler.';
    }

    // patch notes automáticos (posts do Steam marcados como patch)
    const pl = $('#patchList');
    if (pl && STEAM_ARTICLES.length) {
        const patches = STEAM_ARTICLES.filter(a => a.patch).slice(0, 6);
        if (patches.length) {
            pl.innerHTML = patches.map(a => {
                // usa o texto em português quando a tradução já existe
                const primeira = (a.descPT || (a.bodyPT && a.bodyPT[0]) || (a.body && a.body[0]) || a.desc || '');
                const resumo = primeira.slice(0, 210) + (primeira.length > 210 ? '...' : '');
                return `<article class="patch-entry" data-article="${a.id}">
                    ${cardImg(a)}
                    <div class="patch-head"><span class="patch-version">${esc(tituloPT(a))}</span><span class="patch-date">${esc(a.date)}</span></div>
                    <p>${esc(resumo)}</p>
                    <span class="patch-more">Ver o patch completo <i class="fa-solid fa-arrow-right"></i></span>
                </article>`;
            }).join('');
        }
    }
    // os cartões de build agora são montados pelo initBuilds() (dados reais)
    initEsports();                     // esports: torneios reais (data/esports.js)

    document.addEventListener('click', async (e) => {
        const copiarBuild = e.target.closest('[data-copy-build]');
        if (copiarBuild) {
            e.preventDefault();
            e.stopPropagation();
            const artigo = findArticle(copiarBuild.dataset.copyBuild);
            const build = artigo && artigo.builds && artigo.builds[Number(copiarBuild.dataset.buildIndex)];
            if (artigo && build) {
                if (typeof window.cdlTrack === 'function') window.cdlTrack('build_copiar_texto');
                copiarTexto(textoDaBuild(artigo, build), 'Build copiada! Cole no Discord ou no WhatsApp.');
            }
            return;
        }
        const saveBuild = e.target.closest('[data-save-build]');
        if (saveBuild) {
            e.preventDefault();
            e.stopPropagation();
            saveBuildToProfile(saveBuild.dataset.saveBuild);
            return;
        }
        const pngBtn = e.target.closest('.psavedbuild-png');
        if (pngBtn) {
            e.preventDefault();
            e.stopPropagation();
            await copiarBuildPNG(pngBtn.dataset.id);
            return;
        }
        const art = e.target.closest('[data-article]');
        if (art) {
            // se a pessoa segurou Ctrl/Shift (ou clicou com o meio do mouse),
            // deixa o navegador abrir a página de verdade em outra aba
            if (e.ctrlKey || e.metaKey || e.shiftKey) return;
            e.preventDefault();
            openArticle(art.dataset.article);
            return;
        }
    });
}

function findArticle(id) { return [...NEWS, ...GUIDES, ...BUILDS, ...STEAM_ARTICLES].find(a => a.id === id); }

/* Texto da build para colar no Discord/WhatsApp. Usa só o que é real:
   nome, win rate, partidas e a ordem de compra dos itens. */
function textoDaBuild(a, b) {
    const heroi = String(a.title).split(/\s+[\u2014\u2013-]\s+/)[0];
    const itens = (b.itens || []).map((id, i) => {
        const it = itemDe(id);
        const nome = it ? it.n : 'Item ' + id;
        return (i + 1) + '. ' + nome + (it && it.c ? ' (' + money(it.c) + ')' : '');
    });
    return [
        heroi + ' — ' + b.nome,
        'Win rate: ' + String(b.win).replace('.', ',') + '% em ' + money(b.m) + ' partidas',
        '',
        'Ordem de compra:',
        ...itens,
        '',
        'Fonte: deadlock-api.com — Central Deadlock'
    ].join('\n');
}

function openArticle(id) {
    const a = findArticle(id); if (!a) return;
    const items = a.items ? `<div class="pform-sec" style="margin-top:18px">Itens recomendados</div>`
        + a.items.map(([nm, cost]) => `<div class="item-row"><span>${esc(nm)}</span><span class="cost">${money(cost)}</span></div>`).join('') : '';

    // ---- builds reais (aba Builds): ordem de compra + win rate de cada build ----
    const buildsHTML = a.builds ? `
        <p class="sec-note" style="margin-top:18px">As builds mais usadas por quem joga de ${esc(String(a.title).split(' — ')[0])}, com o win rate real de cada uma. Clique em um item para ver os detalhes.</p>
        ${a.builds.map((b, i) => `<div class="build-card">
            <div class="build-head">
                <b>${i === 0 ? '🏆 ' : ''}${esc(b.nome)}</b>
                <div class="build-head-right">
                    <span class="build-wr">${String(b.win).replace('.', ',')}% de vitória</span>
                    <button type="button" class="btn btn-dark btn-sm build-copy" data-copy-build="${esc(a.id)}" data-build-index="${i}" title="Copiar a ordem dos itens para colar no Discord ou no WhatsApp"><i class="fa-regular fa-copy"></i> Copiar build</button>
                </div>
            </div>
            <small>${money(b.m)} partidas registradas com esta build</small>
            <div class="build-itens">${itensDaBuildHTML(b.itens)}</div>
        </div>`).join('')}
        <p class="stat-fonte"><i class="fa-solid fa-screwdriver-wrench"></i> Builds publicadas pela comunidade dentro do próprio jogo. Fonte: deadlock-api.com</p>` : '';
    const corpo = a.patch
        ? `<div class="cm-patch">${a.body.map(p => `<p>${esc(p)}</p>`).join('')}</div>`
        : `<div class="cm-text">${a.body.map(p => `<p>${esc(p)}</p>`).join('')}</div>`;

    // ---- notícias do Steam: resumo + TEXTO INTEIRO (em português e no original) ----
    const temPT = !!a.descPT;
    const resumoPT = temPT
        ? `<div class="cm-pt"><span class="cm-pt-tag"><i class="fa-solid fa-language"></i> Resumo em português</span><p>${esc(a.descPT)}</p></div>`
        : '';
    const corpoPT = a.bodyPT || [];              // texto completo traduzido
    const temCorpoPT = corpoPT.some(x => x);
    const paragrafos = (lista) => `<div class="cm-text">${lista.map(p => `<p>${esc(p)}</p>`).join('')}</div>`;
    // texto principal: em português quando a tradução existe (senão, o original)
    const corpoSteam = temCorpoPT
        ? `<div class="pform-sec" style="margin:24px 0 10px">Texto completo (traduzido para português)</div>
           ${paragrafos(a.body.map((linha, i) => corpoPT[i] || linha))}`
        : (a.body && a.body.length ? paragrafos(a.body) : '');
    // e o original em inglês fica logo abaixo, para conferir
    const original = (a.steam && (temCorpoPT || temPT))
        ? `<div class="pform-sec" style="margin:24px 0 10px">Texto original (em inglês)</div>
           ${a.titlePT ? `<p class="cm-original-title">${esc(a.title)}</p>` : ''}
           ${paragrafos(a.body)}`
        : '';
    const linkSteam = a.url
        ? `<a class="cm-link" href="${esc(a.url)}" target="_blank" rel="noopener">Ver no Steam <i class="fa-solid fa-arrow-up-right-from-square"></i></a>`
        : '';
    // link de verdade para a página da notícia (bom para o Google e para quem quer compartilhar)
    const linkPagina = a.steam
        ? `<a class="cm-link" href="noticia/${esc(a.id)}.html"><i class="fa-solid fa-newspaper"></i> Abrir a página desta notícia</a>`
        : '';
    // guias: link para a página completa do herói (atributos, builds e histórico)
    const linkHeroi = a.heroPage
        ? `<a class="cm-link" href="${esc(a.heroPage)}"><i class="fa-solid fa-id-card"></i> Abrir a página completa do herói</a>`
        : '';
    $('#contentModalBox').innerHTML = `
        <button class="modal-close" data-close="contentModal" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
        ${cardImg(a, 'cm-img')}
        <div class="cm-body">
            <div class="cm-meta"><span class="tag acc">${esc(a.cat)}</span><span class="cm-date">${esc(a.date)}</span>${a.steam ? '<span class="news-src"><i class="fa-brands fa-steam"></i> Notícia oficial</span>' : ''}${a.titlePT ? '<span class="news-src"><i class="fa-solid fa-language"></i> Traduzido</span>' : ''}</div>
            <h2 class="cm-title">${esc(tituloPT(a))}</h2>
            ${resumoPT}
            ${a.steam ? corpoSteam : corpo}
            ${original}
            ${items}
            ${buildsHTML}
            ${linkSteam}
            ${linkPagina}
            ${linkHeroi}
        </div>`;
    openOverlay($('#contentModal'));
}

/* ================= esports (torneios de verdade) =================
   Tudo o que aparece aqui vem do data/esports.js, gerado pelo script
   tools/update-esports.py com os torneios da Liquipedia. Nada é inventado. */
let espLista = { proximos: [], resultados: [] };

function espTierTag(tier) {
    const letra = String(tier || '').trim().toUpperCase().charAt(0);
    return letra ? `<span class="esp-tier t-${letra.toLowerCase()}" title="Tier ${letra} (tamanho do torneio)">${letra}</span>` : '';
}

function espCartaoHTML(t, chave, i) {
    const logo = t.logo
        ? `<img src="${esc(t.logo)}" alt="" loading="lazy" onerror="socorroImagem(this)">`
        : '<i class="fa-solid fa-trophy"></i>';
    const venceu = t.campeao && ['TBD', 'CANCELLED'].indexOf(String(t.campeao).toUpperCase()) < 0;
    const linha = venceu
        ? `Campeão: <b>${esc(t.campeao)}</b>${t.vice && t.vice.toUpperCase() !== 'TBD' ? ` · Vice: ${esc(t.vice)}` : ''}`
        : `${esc(t.premio || '')}${t.local ? ' · ' + esc(t.local) : ''}`;
    return `<button type="button" class="esp-card" data-esporte="${chave}:${i}">
        <span class="esp-logo${t.fundoClaro ? ' clara' : ''}">${logo}</span>
        <span class="esp-info">
            <span class="esp-top">${espTierTag(t.tier)}<span class="esp-data">${esc(t.data || '')}</span></span>
            <span class="news-title">${esc(t.nome)}</span>
            <span class="news-desc">${linha}</span>
        </span>
    </button>`;
}

function abrirEsporte(chave, i) {
    const t = (espLista[chave] || [])[i];
    if (!t) return;
    const venceu = t.campeao && ['TBD', 'CANCELLED'].indexOf(String(t.campeao).toUpperCase()) < 0;
    const linhas = [
        ['Data', t.data],
        ['Premiação', t.premio],
        ['Onde', t.local],
        ['Times', t.times ? t.times + (String(t.times) === '1' ? ' time' : ' times') : ''],
        ['Campeão', venceu ? t.campeao : ''],
        ['Vice-campeão', (venceu && t.vice && t.vice.toUpperCase() !== 'TBD') ? t.vice : '']
    ].filter(l => l[1]);
    $('#contentModalBox').innerHTML = `
        <button class="modal-close" data-close="contentModal" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
        <div class="cm-body">
            <div class="cm-meta">${espTierTag(t.tier)}<span class="cm-date">${esc(t.data || '')}</span><span class="news-src"><i class="fa-solid fa-trophy"></i> Torneio real</span></div>
            <h2 class="cm-title">${esc(t.nome)}</h2>
            ${t.logo ? `<img class="cm-logo${t.fundoClaro ? ' clara' : ''}" src="${esc(t.logo)}" alt="" onerror="socorroImagem(this)">` : ''}
            <div class="esp-ficha">${linhas.map(l => `<div class="esp-linha"><b>${esc(l[0])}</b><span>${esc(l[1])}</span></div>`).join('')}</div>
            <a class="cm-link" href="${esc(t.url || ((window.ESPORTS || {}).fonteUrl || ''))}" target="_blank" rel="noopener">Ver o torneio na Liquipedia <i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>`;
    openOverlay($('#contentModal'));
}

function initEsports() {
    const dados = window.ESPORTS || null;
    const caixaProximos = $('#esportsProximos');
    const caixaResultados = $('#esportsResultados');
    const fonte = $('#esportsFonte');
    if (!caixaProximos || !caixaResultados) return;

    if (!dados || (!(dados.proximos || []).length && !(dados.resultados || []).length)) {
        caixaProximos.innerHTML = '';
        caixaResultados.innerHTML = '<p class="items-count">Não consegui buscar os torneios agora. Os dados entram na próxima atualização (rode <b>atualizar-tudo.bat</b>).</p>';
        return;
    }

    espLista = { proximos: dados.proximos || [], resultados: dados.resultados || [] };
    caixaProximos.innerHTML = espLista.proximos.length
        ? espLista.proximos.map((t, i) => espCartaoHTML(t, 'proximos', i)).join('')
        : '<p class="items-count">Nenhum torneio marcado para os próximos dias.</p>';
    caixaResultados.innerHTML = espLista.resultados.length
        ? espLista.resultados.map((t, i) => espCartaoHTML(t, 'resultados', i)).join('')
        : '<p class="items-count">Ainda não temos resultados recentes.</p>';

    const grade = $('#esports');
    if (grade) {
        $$('[data-esporte]', grade).forEach(b => b.addEventListener('click', () => {
            const partes = String(b.dataset.esporte).split(':');
            abrirEsporte(partes[0], Number(partes[1]));
        }));
    }

    if (fonte) {
        fonte.innerHTML = `<i class="fa-solid fa-trophy"></i> Torneios e resultados reais: <a href="${esc(dados.fonteUrl || '')}" target="_blank" rel="noopener">${esc(dados.fonte || 'Liquipedia')}</a> · atualizado em ${esc(dados.updated || '')}. O jogo não tem uma API de esports, então essa é a fonte pública que usamos; o conteúdo dela é publicado sob a licença CC BY-SA 3.0.`;
    }
}

/* ================= comparar heróis ================= */
let cmpState = { a: 'Abrams', b: 'Bebop' };

function initCompare() {
    const A = $('#cmpA'), B = $('#cmpB');
    const opts = HEROES.map(h => `<option value="${esc(h.name)}">${esc(h.name)}</option>`).join('');
    A.innerHTML = opts; B.innerHTML = opts;
    if (!heroByName(cmpState.a)) cmpState.a = PLAYABLE[0].name;
    if (!heroByName(cmpState.b)) cmpState.b = PLAYABLE[1].name;
    A.value = cmpState.a; B.value = cmpState.b;
    A.addEventListener('change', () => { cmpState.a = A.value; renderCompare(); });
    B.addEventListener('change', () => { cmpState.b = B.value; renderCompare(); });
    $('#cmpSwap').addEventListener('click', () => {
        const t = cmpState.a; cmpState.a = cmpState.b; cmpState.b = t;
        A.value = cmpState.a; B.value = cmpState.b; renderCompare();
    });
    $('#cmpRandom').addEventListener('click', () => {
        const pick = () => PLAYABLE[Math.floor(Math.random() * PLAYABLE.length)].name;
        cmpState.a = pick(); cmpState.b = pick();
        A.value = cmpState.a; B.value = cmpState.b; renderCompare();
    });
    const compartilhar = $('#cmpShare');
    if (compartilhar) compartilhar.addEventListener('click', copiarLinkComparacao);
    const baixar = $('#cmpDownload');
    if (baixar) baixar.addEventListener('click', baixarCartaoComparacao);
    renderCompare();
}

function renderCompare() {
    const a = heroByName(cmpState.a), b = heroByName(cmpState.b);
    if (!a || !b) return;

    $('#cmpHead').innerHTML = [a, b].map(h => `
        <div class="cmp-hero">
            ${pennant(h, 150)}
            <h3>${esc(h.name)}</h3>
            <p>${h.soon ? 'Em breve' : esc(h.role) + (h.arch !== '—' ? ' · ' + esc(h.arch) : '')}</p>
            <div class="hc-tags">${h.soon ? '<span class="tag vio">Em breve</span>' : `<span class="tag">${esc(h.role)}</span><span class="tag ${tierClass(h.tier)}">Tier ${h.tier}</span>`}</div>
        </div>`).join('');

    const score = { tier: h => 5 - 'SABCD'.indexOf(h.tier), hp: h => h.hp, spd: h => h.spd, win: h => +h.win, pick: h => +h.pick, diff: h => 4 - h.diff, dominio: h => 4 - (h.dominio || h.diff) };
    const disp = { tier: h => h.tier, hp: h => String(h.hp), spd: h => h.spd + ' m/s', win: h => h.win + '%', pick: h => h.pick + '%', diff: h => DIFF_LABEL[h.diff], dominio: h => DIFF_LABEL[h.dominio || h.diff] };
    const labels = { tier: 'Tier', hp: 'Vida', spd: 'Velocidade', win: 'Win rate', pick: 'Pick rate', diff: 'Dificuldade (aprender)', dominio: 'Dificuldade (masterizar)' };

    $('#cmpRows').innerHTML = ['tier', 'hp', 'spd', 'win', 'pick', 'diff', 'dominio'].map(k => {
        const sa = a.soon ? 0 : score[k](a), sb = b.soon ? 0 : score[k](b);
        const max = Math.max(sa, sb, 1);
        const aBest = !a.soon && sa > sb, bBest = !b.soon && sb > sa;
        const aw = a.soon ? 0 : Math.max(4, sa / max * 100), bw = b.soon ? 0 : Math.max(4, sb / max * 100);
        return `<div class="cmp-row">
            <div class="cmp-cell a"><div class="cmp-val ${aBest ? 'best' : ''}">${a.soon ? '—' : esc(disp[k](a))}</div><div class="cmp-bar"><i style="width:${aw}%"></i></div></div>
            <div class="cmp-label">${labels[k]}</div>
            <div class="cmp-cell b"><div class="cmp-val ${bBest ? 'best' : ''}">${b.soon ? '—' : esc(disp[k](b))}</div><div class="cmp-bar"><i style="width:${bw}%"></i></div></div>
        </div>`;
    }).join('');
}

/* link e cartão da comparação: o mesmo par de heróis que está na tela */
function comparacaoURL() {
    return location.href.split('#')[0] + '#comparar=' + encodeURIComponent(cmpState.a) + ',' + encodeURIComponent(cmpState.b);
}

function copiarLinkComparacao() {
    if (typeof window.cdlTrack === 'function') window.cdlTrack('comparar_copiar_link');
    copiarTexto(comparacaoURL(), 'Link da comparação copiado!');
}

function checkCompareLink() {
    const m = location.hash.match(/^#comparar=(.+)$/);
    if (!m) return;
    const partes = m[1].split(',').map(p => {
        try { return decodeURIComponent(p); } catch (e) { return ''; }
    });
    const a = heroByName(partes[0]), b = heroByName(partes[1]);
    if (!a || !b) return;
    cmpState.a = a.name;
    cmpState.b = b.name;
    const selA = $('#cmpA'), selB = $('#cmpB');
    if (selA) selA.value = cmpState.a;
    if (selB) selB.value = cmpState.b;
    showSection('comparar');
    renderCompare();
    history.replaceState(null, '', location.pathname + location.search);
}

async function baixarCartaoComparacao() {
    const a = heroByName(cmpState.a), b = heroByName(cmpState.b);
    if (!a || !b) { showToast('Escolha dois heróis para comparar.', 'error'); return; }
    try {
        const W = 1000, H = 600;
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const ctx = c.getContext('2d');
        const acento = (profile.accent && profile.accent !== 'auto') ? profile.accent : '#b6f24a';
        const font = 'Inter, "Segoe UI", system-ui, sans-serif';
        const fontUI = 'Poppins, Inter, "Segoe UI", system-ui, sans-serif';

        ctx.fillStyle = '#0e1013'; ctx.fillRect(0, 0, W, H);

        // cabeçalho
        ctx.fillStyle = acento;
        ctx.font = `800 20px ${fontUI}`;
        ctx.fillText('COMPARAR HERÓIS', 48, 52);
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255,255,255,.38)';
        ctx.font = `600 14px ${font}`;
        ctx.fillText(siteLabel(), 952, 52);
        ctx.textAlign = 'left';

        // painel de cada herói
        const painel = async (h, x) => {
            const y = 76, w = 424, alt = 232;
            ctx.fillStyle = 'rgba(255,255,255,.06)';
            roundRectPath(ctx, x, y, w, alt, 14); ctx.fill();
            const lado = 150, altImg = 204;
            const img = h.soon ? null : await loadImg('assets/heroes/' + h.file);
            if (img) {
                ctx.save(); roundRectPath(ctx, x + 14, y + 14, lado, altImg, 10); ctx.clip();
                drawCover(ctx, img, x + 14, y + 14, lado, altImg); ctx.restore();
            } else {
                ctx.fillStyle = acento;
                roundRectPath(ctx, x + 14, y + 14, lado, altImg, 10); ctx.fill();
                ctx.fillStyle = '#0c0c0e';
                ctx.font = `800 46px ${fontUI}`;
                ctx.textAlign = 'center';
                ctx.fillText(initials(h.name), x + 14 + lado / 2, y + 14 + altImg * 0.58);
                ctx.textAlign = 'left';
            }
            const tx = x + 182;
            ctx.fillStyle = '#fff';
            ctx.font = `800 25px ${fontUI}`;
            ctx.fillText(cortarTexto(ctx, h.name, 224), tx, y + 48);
            ctx.fillStyle = 'rgba(255,255,255,.62)';
            ctx.font = `500 15px ${font}`;
            const sub = [h.role, h.arch && h.arch !== '—' ? h.arch : ''].filter(Boolean).join(' · ');
            ctx.fillText(cortarTexto(ctx, sub, 224), tx, y + 74);
            if (h.soon) {
                ctx.fillStyle = acento;
                ctx.font = `700 14px ${fontUI}`;
                ctx.fillText('EM BREVE', tx, y + 108);
            } else {
                ctx.fillStyle = acento;
                roundRectPath(ctx, tx, y + 92, 66, 26, 8); ctx.fill();
                ctx.fillStyle = '#0c0c0e';
                ctx.font = `800 14px ${fontUI}`;
                ctx.textAlign = 'center';
                ctx.fillText('TIER ' + h.tier, tx + 33, y + 110);
                ctx.textAlign = 'left';
                ctx.fillStyle = 'rgba(255,255,255,.55)';
                ctx.font = `500 14px ${font}`;
                ctx.fillText(cortarTexto(ctx, DIFF_LABEL[h.diff] || 'Dificuldade: —', 224), tx, y + 150);
                ctx.fillText(cortarTexto(ctx, h.win != null ? h.win + '% de vitória' : '', 224), tx, y + 174);
                ctx.fillText(cortarTexto(ctx, h.pick != null ? h.pick + '% de pick' : '', 224), tx, y + 198);
            }
        };
        await painel(a, 48);
        await painel(b, 528);

        // VS no meio
        ctx.beginPath(); ctx.arc(500, 192, 34, 0, Math.PI * 2);
        ctx.fillStyle = acento; ctx.fill();
        ctx.fillStyle = '#0c0c0e';
        ctx.font = `800 18px ${fontUI}`;
        ctx.textAlign = 'center';
        ctx.fillText('VS', 500, 199);
        ctx.textAlign = 'left';

        // linhas de comparação (os mesmos números da tela)
        const linhas = [
            ['Tier', h => 'Tier ' + h.tier, h => 5 - 'SABCD'.indexOf(h.tier)],
            ['Vida', h => String(h.hp), h => h.hp],
            ['Velocidade', h => h.spd + ' m/s', h => h.spd],
            ['Win rate', h => h.win + '%', h => +h.win],
            ['Pick rate', h => h.pick + '%', h => +h.pick],
            ['Dificuldade', h => DIFF_LABEL[h.diff] || '—', h => h.diff != null ? 4 - h.diff : 0]
        ];
        let y = 338;
        linhas.forEach(([rotulo, valor, peso]) => {
            ctx.strokeStyle = 'rgba(255,255,255,.08)';
            ctx.beginPath(); ctx.moveTo(48, y + 31); ctx.lineTo(952, y + 31); ctx.stroke();
            const va = a.soon ? '—' : valor(a);
            const vb = b.soon ? '—' : valor(b);
            const pa = a.soon ? 0 : peso(a), pb = b.soon ? 0 : peso(b);
            ctx.font = `700 17px ${fontUI}`;
            ctx.textAlign = 'right';
            ctx.fillStyle = (!a.soon && pa > pb) ? acento : 'rgba(255,255,255,.78)';
            ctx.fillText(String(va == null ? '—' : va), 452, y + 20);
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(255,255,255,.42)';
            ctx.font = `700 11px ${fontUI}`;
            ctx.fillText(rotulo.toUpperCase(), 500, y + 19);
            ctx.textAlign = 'left';
            ctx.fillStyle = (!b.soon && pb > pa) ? acento : 'rgba(255,255,255,.78)';
            ctx.font = `700 17px ${fontUI}`;
            ctx.fillText(String(vb == null ? '—' : vb), 548, y + 20);
            y += 38;
        });

        // rodapé
        ctx.fillStyle = 'rgba(255,255,255,.32)';
        ctx.font = `500 13px ${font}`;
        ctx.fillText(siteLabel(), 48, 584);
        ctx.textAlign = 'right';
        ctx.fillText('Dados reais: deadlock-api.com', 952, 584);
        ctx.textAlign = 'left';

        salvarCanvas(c, 'comparacao-' + slugJS(a.name) + '-vs-' + slugJS(b.name) + '-central-deadlock.png', 'Cartão da comparação baixado!');
    } catch (e) {
        console.error('Falha ao gerar o cartão da comparação:', e);
        showToast('Não foi possível gerar o cartão da comparação.', 'error');
    }
}

/* ================= dados reais do jogo (itens, builds, contadores, ranking) =================
   Tudo isto vem do arquivo data/game-data.js, gerado por tools/update-game-data.py,
   e do data/hero-history.js (win rate semana a semana). Nada aqui é inventado. */
function dadosJogo() { return window.GAME_DATA || null; }
function dadosHist() { return window.HERO_HISTORY || null; }

function apiIdDe(nome) {
    const g = dadosJogo();
    return (g && g.ids && g.ids[nome]) || null;
}
function heroiPorApiId(id) {
    const g = dadosJogo();
    if (!g || !g.ids) return null;
    const nome = Object.keys(g.ids).find(n => String(g.ids[n]) === String(id));
    return nome ? heroByName(nome) : null;
}
/* transforma "Lady Geist" em "lady-geist" (igual ao nome do arquivo em /heroi) */
function slugJS(texto) {
    return String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
}
function itemDe(id) {
    const g = dadosJogo();
    return (g && g.itens && g.itens[String(id)]) || null;
}

/* Os itens de uma build real (aba Builds). O arquivo data/builds.js guarda só
   os IDs dos itens — o nome, o preço e o ícone vêm da lista da loja que o site
   já tem carregada. Assim o arquivo fica leve e a página abre rápido. */
function itensDaBuildHTML(lista) {
    return (lista || []).map(id => {
        const it = itemDe(id);
        if (!it) return '';
        return `<button type="button" class="build-item" data-item="${esc(id)}" title="${esc(it.n)}${it.c ? ' — ' + money(it.c) + ' almas' : ''}">${it.i ? `<img src="${esc(it.i)}" alt="" loading="lazy" onerror="socorroImagem(this)">` : ''}<em>${esc(it.n)}</em></button>`;
    }).join('');
}

function itensDaBuildNomes(lista) {
    return (lista || []).map(id => { const it = itemDe(id); return it ? it.n : ''; }).join(' ');
}
function itemImg(item, cls = '') {
    if (!item || !item.i) return `<i class="fa-solid fa-gem ${cls}"></i>`;
    return `<img class="${cls}" src="${esc(item.i)}" alt="" loading="lazy" onerror="this.parentNode.innerHTML='<i class=\\'fa-solid fa-gem\\'></i>'">`;
}
const ITEM_TIPO_NOME = { weapon: 'Arma', vitality: 'Vitalidade', spirit: 'Espírito' };
const ITEM_TIPO_EMOJI = { weapon: '🔫', vitality: '💚', spirit: '🔮' };

/* ---------- itens da loja ---------- */
const ITEM_TIPOS = [['todos', 'Todos'], ['weapon', 'Armas'], ['vitality', 'Vitalidade'], ['spirit', 'Espírito']];
let itemTipo = 'todos', itemBusca = '';

function initItens() {
    const grid = $('#itemsGrid');
    if (!grid) return;
    const g = dadosJogo();
    if (!g || !g.itens || !Object.keys(g.itens).length) {
        grid.innerHTML = '<p class="muted-txt">Os itens reais do jogo entram aqui na próxima atualização. Dê dois cliques em <b>atualizar-tudo.bat</b> (ou espere o robô do GitHub).</p>';
        return;
    }
    const tipos = $('#itemsTipos');
    if (tipos) {
        tipos.innerHTML = ITEM_TIPOS.map(([k, l]) => {
            const qtd = k === 'todos' ? Object.keys(g.itens).length : Object.values(g.itens).filter(i => i.s === k).length;
            return `<button type="button" class="pill ${itemTipo === k ? 'on' : ''}" data-itemtipo="${k}">${l} <small>${qtd}</small></button>`;
        }).join('');
        $$('[data-itemtipo]', tipos).forEach(b => b.addEventListener('click', () => { itemTipo = b.dataset.itemtipo; initItens(); }));
    }
    const busca = $('#itemsSearch');
    if (busca && !busca.dataset.pronto) {
        busca.dataset.pronto = '1';
        busca.addEventListener('input', () => { itemBusca = busca.value; renderItens(); });
    }
    if (!initItens.ligado) {
        initItens.ligado = true;
        document.addEventListener('click', (e) => {
            const el = e.target.closest('[data-item]');
            if (el) openItem(el.dataset.item);
        });
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter') return;
            const el = document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-item]');
            if (el) openItem(el.dataset.item);
        });
    }
    renderItens();
}

function renderItens() {
    const g = dadosJogo(), grid = $('#itemsGrid');
    if (!g || !grid || !g.itens) return;
    const q = (itemBusca || '').trim().toLowerCase();
    let lista = Object.entries(g.itens);
    if (itemTipo !== 'todos') lista = lista.filter(([, i]) => i.s === itemTipo);
    if (q) lista = lista.filter(([, i]) => (i.n + ' ' + (i.en || '') + ' ' + (i.d || '')).toLowerCase().includes(q));
    lista.sort((a, b) => (a[1].t - b[1].t) || (a[1].c - b[1].c) || a[1].n.localeCompare(b[1].n, 'pt'));
    grid.innerHTML = lista.length
        ? lista.map(([id, i]) => itemCardHTML(id, i)).join('')
        : '<p class="muted-txt">Nenhum item encontrado. Tente outro nome.</p>';
    const cont = $('#itemsCount');
    if (cont) cont.innerHTML = `Mostrando <b>${lista.length}</b> de <b>${Object.keys(g.itens).length}</b> itens da loja · preço e efeito direto do jogo`;
}

function itemCardHTML(id, item) {
    return `<article class="item-card" data-item="${esc(id)}" tabindex="0" title="Ver detalhes de ${esc(item.n)}">
        <div class="item-ico">${itemImg(item)}</div>
        <div class="item-body">
            <div class="item-top"><h3>${esc(item.n)}</h3><span class="item-cost">${item.c ? money(item.c) : 'grátis'}</span></div>
            <span class="item-tipo ${item.s}">${ITEM_TIPO_EMOJI[item.s] || ''} ${ITEM_TIPO_NOME[item.s] || ''} · Tier ${item.t}${item.a ? ' · Ativo' : ''}</span>
            ${item.win != null ? `<span class="item-wr"><i class="fa-solid fa-chart-line"></i> <b>${item.win}%</b> de vitória quando comprado</span>` : ''}
        </div>
    </article>`;
}

function openItem(id) {
    const item = itemDe(id);
    const caixa = $('#itemModalBox');
    if (!item || !caixa) return;
    if (typeof window.cdlTrack === 'function') window.cdlTrack('item_abrir');
    caixa.innerHTML = `
        <button class="modal-close" data-close="itemModal" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
        <div class="im">
            <div class="im-top">
                <div class="im-ico">${itemImg(item)}</div>
                <div>
                    <h1>${esc(item.n)}</h1>
                    <p class="im-en">${esc(item.en || '')}</p>
                    <div class="hp-tags" style="justify-content:flex-start">
                        <span class="tag">${ITEM_TIPO_NOME[item.s] || ''}</span>
                        <span class="tag cy">Tier ${item.t}</span>
                        ${item.a ? '<span class="tag acc">Item ativo</span>' : ''}
                        <span class="tag warn">${item.c ? money(item.c) + ' almas' : 'grátis'}</span>
                    </div>
                </div>
            </div>
            ${item.d ? `<p class="im-desc">${esc(item.d)}</p>` : '<p class="muted-txt">Este item não tem descrição de efeito na loja do jogo.</p>'}
            ${item.win != null ? `<div class="im-stats">
                <div class="pg-stat"><b>${item.win}%</b><small>win rate</small></div>
                <div class="pg-stat"><b>${item.x ? money(item.x) : '—'}</b><small>compras registradas</small></div>
            </div>` : ''}
            <p class="stat-fonte"><i class="fa-solid fa-chart-simple"></i> Números reais de partidas, via deadlock-api.com</p>
            <a class="btn btn-dark btn-block" style="margin-top:14px" href="item/${esc(slugJS(item.en || item.n))}.html"><i class="fa-solid fa-up-right-from-square"></i> Página do item</a>
        </div>`;
    openOverlay($('#itemModal'));
}

/* ---------- elos de verdade (brasões oficiais do jogo) ---------- */
function dadosElos() { return window.ELOS || null; }

function initElos() {
    const caixa = $('#elosBox');
    if (!caixa) return;
    const d = dadosElos();
    if (!d || !d.faixas || !d.faixas.length) {
        caixa.innerHTML = '<p class="muted-txt">Os elos reais entram aqui na próxima atualização (rode <b>atualizar-tudo.bat</b>).</p>';
        return;
    }
    const nota = $('#elosNota');
    if (nota) nota.innerHTML = `<i class="fa-solid fa-users"></i> ${d.total.toLocaleString('pt-BR')} jogadores classificados · atualizado em ${esc(d.updated)}`;
    const maior = Math.max.apply(null, d.faixas.map(f => f.pct));
    caixa.innerHTML = '<div class="elos-lista">' + d.faixas.map(f => `
        <div class="elo-linha">
            ${f.img ? `<img class="elo-brasao" src="${esc(f.img)}" alt="Brasão do elo ${esc(f.nome)}" loading="lazy">` : ''}
            <div class="elo-info">
                <div class="elo-topo"><b>${esc(f.nome)}</b><span>${String(f.pct).replace('.', ',')}%</span></div>
                <div class="elo-barra"><i style="width:${Math.max(2, (f.pct / maior) * 100).toFixed(1)}%"></i></div>
                <div class="elo-qtd">${f.jogadores.toLocaleString('pt-BR')} jogadores</div>
            </div>
        </div>`).join('') + '</div>';
}

/* ---------- ranking real ---------- */
const REGIOES_RANK = [['SAmerica', 'América do Sul'], ['NAmerica', 'América do Norte'], ['Europe', 'Europa'], ['Asia', 'Ásia'], ['Oceania', 'Oceania']];
let rankRegiao = 'SAmerica';

/* Janela do jogador do ranking: mostra o que a Valve manda (nome, posição e os
   heróis mais jogados) e busca o perfil real dele no Steam pelo nome. */
async function abrirRankJogador(nome, pos) {
    const g = dadosJogo();
    const rotulo = (REGIOES_RANK.filter(r => r[0] === rankRegiao)[0] || [rankRegiao])[1] || rankRegiao;
    const linha = (((g || {}).ranking || {})[rankRegiao] || []).filter(p => String(p.n) === String(nome))[0] || {};
    const herois = (linha.h || []).map(id => heroiPorApiId(id)).filter(Boolean);
    const caixa = $('#contentModalBox');
    caixa.innerHTML = `
        <button class="modal-close" data-close="contentModal" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
        <div class="cm-body">
            <div class="cm-meta"><span class="tag acc">#${esc(pos)}</span><span class="cm-date">${esc(rotulo)}</span><span class="news-src"><i class="fa-solid fa-trophy"></i> Ranking real</span></div>
            <h2 class="cm-title">${esc(nome)}</h2>
            <div class="cm-text"><p>Posição <b>#${esc(pos)}</b> no ranking da região <b>${esc(rotulo)}</b>, direto do jogo (dados da Valve via deadlock-api.com). O ranking traz o nome e os heróis mais jogados — o ID da conta não vem junto, por isso a busca abaixo é feita pelo nome.</p></div>
            ${herois.length ? `<div class="pform-sec" style="margin:18px 0 10px">Heróis mais jogados</div>
                <div class="rk-lista">${herois.map(h => `<span class="rk-heroi"><img src="assets/heroes/${esc(h.file)}" alt="" loading="lazy"><b>${esc(h.name)}</b></span>`).join('')}</div>` : ''}
            <div class="pform-sec" style="margin:22px 0 10px">Perfil de verdade no Steam</div>
            <div id="rankAchados"><p class="muted-txt"><i class="fa-solid fa-spinner fa-spin"></i> Procurando pelo nome...</p></div>
        </div>`;
    openOverlay($('#contentModal'));

    const alvo = $('#rankAchados');
    let lista = [];
    try {
        const achados = await steamPedir('/players/steam-search?limit=6&search_query=' + encodeURIComponent(nome));
        lista = Array.isArray(achados) ? achados : [];
    } catch (e) { lista = []; }
    if (!alvo || !document.body.contains(alvo)) return;   // já fecharam a janela
    if (!lista.length) {
        alvo.innerHTML = '<p class="muted-txt">O Steam não devolveu nenhuma conta com esse nome. Muitos jogadores usam um apelido diferente dentro do jogo.</p>';
        return;
    }
    alvo.innerHTML = lista.map((j, i) => `<button type="button" class="steam-achado" data-rankachado="${i}">
            <img src="${esc(j.avatarmedium || j.avatar || '')}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
            <span><b>${esc(j.personaname || 'Jogador')}</b><small>${j.matches_played_last_30d ? j.matches_played_last_30d + ' partidas nos últimos 30 dias' : 'conta do Steam'}</small></span>
            <i class="fa-solid fa-chevron-right"></i>
        </button>`).join('');
    $$('[data-rankachado]', alvo).forEach(b => b.addEventListener('click', () => {
        const j = lista[Number(b.dataset.rankachado)];
        if (!j) return;
        closeOverlay($('#contentModal'));
        showSection('perfil');
        steamCarregar(j.account_id, j.personaname, j.avatarfull || j.avatar, j.profileurl);
        showToast('Abrindo o perfil real de ' + (j.personaname || 'jogador') + '...');
    }));
}

function initRanking() {
    const tab = $('#rankTable');
    if (!tab) return;
    const g = dadosJogo();
    if (!g || !g.ranking || !Object.keys(g.ranking).length) {
        tab.innerHTML = '<p class="muted-txt">O ranking real entra aqui na próxima atualização (rode <b>atualizar-tudo.bat</b>).</p>';
        return;
    }
    // A temporada nova pode estar vazia numa região (os jogadores ainda estão
    // calibrando). Abre na primeira região que tem gente, em vez de mostrar
    // uma tabela sem nenhuma linha.
    const temJogadores = k => Array.isArray(g.ranking[k]) && g.ranking[k].length > 0;
    if (!temJogadores(rankRegiao)) {
        const ordem = REGIOES_RANK.map(([k]) => k).concat(Object.keys(g.ranking));
        const comGente = ordem.find(temJogadores);
        if (comGente) rankRegiao = comGente;
    }
    const reg = $('#rankRegioes');
    if (reg) {
        reg.innerHTML = REGIOES_RANK.filter(([k]) => g.ranking[k]).map(([k, l]) =>
            `<button type="button" class="pill ${rankRegiao === k ? 'on' : ''}" data-rankreg="${k}">${l}</button>`).join('');
        $$('[data-rankreg]', reg).forEach(b => b.addEventListener('click', () => { rankRegiao = b.dataset.rankreg; initRanking(); }));
    }
    const linhas = (g.ranking[rankRegiao] || []).slice(0, 50);
    if (!linhas.length) {
        const rotuloVazio = (REGIOES_RANK.filter(r => r[0] === rankRegiao)[0] || [rankRegiao])[1] || rankRegiao;
        tab.innerHTML = `<p class="muted-txt">Ainda não há jogadores classificados em <b>${esc(rotuloVazio)}</b> nesta temporada. Escolha outra região acima.</p>`;
        const fVazio = $('#rankFonte');
        if (fVazio) fVazio.innerHTML = `<i class="fa-solid fa-trophy"></i> Ranking real do jogo via deadlock-api.com · atualizado em ${esc(g.updated)}`;
        const nVazio = $('#rankNota');
        if (nVazio) nVazio.innerHTML = '';
        return;
    }
    const comHerois = linhas.filter(p => (p.h || []).length).length > linhas.length / 2;
    const cls = comHerois ? ' com-herois' : '';
    tab.innerHTML = `<div class="ranking-head${cls}"><span>#</span><span>Jogador</span>${comHerois ? '<span>Heróis mais jogados</span>' : ''}</div>` +
        linhas.map(p => `<div class="ranking-row${cls}" data-ranknome="${esc(p.n)}" data-rankpos="${p.r}" role="button" tabindex="0" title="Ver os detalhes deste jogador">
            <span class="rank-pos">${p.r}</span>
            <span class="rank-name">${esc(p.n)}</span>
            ${comHerois ? `<span class="rank-heroes">${(p.h || []).map(id => {
                const h = heroiPorApiId(id);
                return h ? `<img src="assets/heroes/${esc(h.file)}" alt="${esc(h.name)}" title="${esc(h.name)}" loading="lazy" onerror="socorroImagem(this)">` : '';
            }).join('') || '<em>—</em>'}</span>` : ''}
        </div>`).join('');
    // clicar em um jogador abre os detalhes dele (e busca o perfil real no Steam)
    $$('.ranking-row', tab).forEach(l => {
        l.addEventListener('click', () => abrirRankJogador(l.dataset.ranknome, l.dataset.rankpos));
        l.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); abrirRankJogador(l.dataset.ranknome, l.dataset.rankpos); }
        });
    });
    const f = $('#rankFonte');
    const info = (g.rankingInfo && g.rankingInfo.regioes && g.rankingInfo.regioes[rankRegiao]) || null;
    if (f) f.innerHTML = `<i class="fa-solid fa-trophy"></i> Top ${linhas.length} jogadores da região · ranking real do jogo via deadlock-api.com${info && info.nome ? ` · ${esc(info.nome)}` : ''} · atualizado em ${esc(g.updated)}`;

    // Os brasões de elo de verdade: quem está no ranking já chegou no elo mais alto.
    const nota = $('#rankNota');
    if (nota) {
        let htmlNota = '';

        // Aviso quando a temporada nova ainda está vazia e mostramos a anterior.
        const temporadaAtual = (g.rankingInfo && g.rankingInfo.atual) || null;
        if (info && info.anterior) {
            htmlNota += `<div class="rank-temporada"><i class="fa-solid fa-circle-info"></i><span>A <b>${esc((temporadaAtual && temporadaAtual.nome) || 'temporada nova')}</b>${temporadaAtual && temporadaAtual.inicio ? ` começou em ${esc(temporadaAtual.inicio)}` : ' começou agora'} e os jogadores ainda estão calibrando. Mostrando a última temporada completa: <b>${esc(info.nome)}</b>${info.inicio ? ` (desde ${esc(info.inicio)})` : ''}.</span></div>`;
        } else if (info && info.nome) {
            htmlNota += `<div class="rank-temporada"><i class="fa-solid fa-circle-info"></i><span>Temporada <b>${esc(info.nome)}</b>${info.inicio ? ` · desde ${esc(info.inicio)}` : ''}.</span></div>`;
        }

        const elos = dadosElos();
        const eternus = elos ? (elos.todos || []).filter(e => e.tier === 11)[0] : null;
        if (eternus) {
            htmlNota += `
            ${eternus.img ? `<img src="${esc(eternus.img)}" alt="Brasão do elo ${esc(eternus.nome)}">` : ''}
            <div>
                <b>Todo mundo aqui está no elo mais alto: ${esc(eternus.nome)}</b>
                <span>O ranking mostra só o topo de cada região, então todos já chegaram no último elo do jogo. Para ver quantos jogadores estão em cada elo, abra a aba <b>Estatísticas</b>.</span>
            </div>`;
        }
        nota.innerHTML = htmlNota;
    }
}

/* ---------- histórico de win rate ---------- */
function serieHistorico(nome) {
    const hist = dadosHist();
    if (!hist || !hist.herois || !hist.herois[nome]) return null;
    return hist.herois[nome];
}

/* gráfico pequeno (dentro da ficha do herói) */
function sparklineHTML(nome) {
    const serie = serieHistorico(nome);
    const hist = dadosHist();
    if (!serie || !hist || serie.length < 3) return '';
    const passo = Math.max(1, Math.ceil(serie.length / 20));
    const pontos = serie.map((v, i) => (v == null || i % passo) ? null : [i, v]).filter(Boolean);
    if (pontos.length < 3) return '';
    const vals = pontos.map(p => p[1]);
    const min = Math.min(...vals) - 1, max = Math.max(...vals) + 1;
    const W = 100, H = 34;
    const px = i => (W * pontos.findIndex(p => p[0] === i)) / (pontos.length - 1);
    const py = v => H - ((v - min) / Math.max(0.001, max - min)) * H;
    const coords = pontos.map(([i, v]) => `${px(i).toFixed(2)},${py(v).toFixed(2)}`);
    const linha = 'M' + coords.join(' L');
    return `<div class="hist">
        <svg viewBox="0 0 ${W} ${H}" class="hist-svg" preserveAspectRatio="none">
            <path d="${linha} L ${W} ${H} L 0 ${H} Z" class="hist-area"></path>
            <path d="${linha}" class="hist-linha" vector-effect="non-scaling-stroke"></path>
        </svg>
        <div class="hist-labels">
            <span>${esc(hist.semanas[pontos[0][0]] || '')} → ${esc(hist.semanas[pontos[pontos.length - 1][0]] || '')}</span>
            <span>mín ${Math.min(...vals)}% · máx ${Math.max(...vals)}%</span>
        </div>
    </div>`;
}

/* top de jogadores do herói (ranking do próprio jogo, por região) */
function topJogadoresHTML(h) {
    const dados = window.TOP_JOGADORES;
    if (!dados || !dados.herois) return '';
    const g = dadosJogo();
    const apiId = (g && g.ids) ? g.ids[h.name] : null;
    const porRegiao = apiId == null ? null : dados.herois[String(apiId)];
    if (!porRegiao) return '';

    const blocos = Object.entries(dados.regioes || {}).map(([codigo, rotulo]) => {
        const lista = porRegiao[codigo];
        if (!lista || !lista.length) return '';
        return `<div class="top-reg"><b>${esc(rotulo)}</b><ol class="top-lista">` +
            lista.slice(0, 5).map(([nome, pos]) =>
                `<li><span class="top-pos">${esc(pos)}º</span><span class="top-nome">${esc(nome)}</span></li>`).join('') +
            '</ol></div>';
    }).filter(Boolean);
    if (!blocos.length) return '';

    const notaTemporada = dados.temporadaAnterior
        ? `<p class="sec-note"><i class="fa-solid fa-circle-info"></i> A ${esc((dados.temporadaAtual && dados.temporadaAtual.nome) || 'temporada nova')} ainda está calibrando. Esta lista é da última temporada completa${dados.temporada && dados.temporada.nome ? ` (${esc(dados.temporada.nome)})` : ''}.</p>`
        : '';

    return `<h2 class="pform-sec" style="margin-top:22px">Melhores jogadores de ${esc(h.name)}</h2>
        <p class="sec-note">O ranking do próprio jogo para este herói, por região. Atualizado em ${esc(dados.updated || '')}.</p>
        ${notaTemporada}
        <div class="top-grid">${blocos.join('')}</div>
        <p class="stat-fonte"><i class="fa-solid fa-ranking-star"></i> Fonte: deadlock-api.com</p>`;
}

/* gráfico grande da aba Estatísticas (6 melhores heróis) */
function renderHistorico() {
    const caixa = $('#statsHist');
    if (!caixa) return;
    const hist = dadosHist();
    if (!hist || !hist.herois || !hist.semanas || hist.semanas.length < 4) {
        caixa.innerHTML = '<p class="muted-txt">O histórico aparece na próxima atualização.</p>';
        return;
    }
    const ultimo = serie => { const v = serie.slice().reverse().find(x => x != null); return v == null ? -1 : v; };
    const nomes = Object.keys(hist.herois).filter(n => { const h = heroByName(n); return h && !h.soon; });
    nomes.sort((a, b) => ultimo(hist.herois[b]) - ultimo(hist.herois[a]));
    const escolhidos = nomes.slice(0, 6);
    const CORES = ['#b6f24a', '#22d3ee', '#f472b6', '#fbbf24', '#8b5cf6', '#34d399'];
    const n = hist.semanas.length;
    const W = 1000, H = 300, PAD = 10;
    const todos = escolhidos.flatMap(nm => hist.herois[nm].filter(v => v != null));
    if (!todos.length) { caixa.innerHTML = ''; return; }
    const min = Math.floor(Math.min(...todos) - 1), max = Math.ceil(Math.max(...todos) + 1);
    const px = i => (PAD + (W - 2 * PAD) * (n <= 1 ? 0 : i / (n - 1))).toFixed(1);
    const py = v => (H - PAD - (H - 2 * PAD) * ((v - min) / Math.max(0.001, max - min))).toFixed(1);
    let grade = '';
    for (let g5 = 0; g5 <= 4; g5++) {
        const val = min + (max - min) * g5 / 4;
        const y = py(val);
        grade += `<line x1="${PAD}" y1="${y}" x2="${W - PAD}" y2="${y}" class="hist-grade"></line>
                  <text x="${PAD + 4}" y="${+y - 4}" class="hist-grade-txt">${val.toFixed(1)}%</text>`;
    }
    const linhas = escolhidos.map((nm, k) => {
        const coords = hist.herois[nm].map((v, i) => v == null ? null : `${px(i)},${py(v)}`).filter(Boolean);
        return `<polyline points="${coords.join(' ')}" fill="none" stroke="${CORES[k]}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"></polyline>`;
    }).join('');
    const legenda = escolhidos.map((nm, k) => {
        const h = heroByName(nm);
        const u = ultimo(hist.herois[nm]);
        return `<button type="button" class="hist-leg" data-hero="${esc(nm)}"><i style="background:${CORES[k]}"></i>
            <img src="assets/heroes/${esc(h.file)}" alt="" onerror="socorroImagem(this)"> ${esc(nm)} <b>${u}%</b></button>`;
    }).join('');
    caixa.innerHTML = `
        <div class="hist-box">
            <svg viewBox="0 0 ${W} ${H}" class="hist-grande" preserveAspectRatio="none">
                ${grade}${linhas}
            </svg>
            <div class="hist-rodape">
                <span>${esc(hist.semanas[0])}</span>
                <span>${esc(hist.semanas[Math.floor(n / 2)])}</span>
                <span>${esc(hist.semanas[n - 1])}</span>
            </div>
        </div>
        <div class="hist-legenda">${legenda}</div>
        <p class="stat-fonte"><i class="fa-solid fa-chart-line"></i> Win rate semana a semana (${n} semanas de partidas reais). Clique em um herói para abrir a ficha. Fonte: deadlock-api.com</p>`;
    $$('[data-hero]', caixa).forEach(b => b.addEventListener('click', () => openHero(b.dataset.hero)));
}

/* ================= home ================= */
function initHome() {
    // ---- banner com a notícia mais nova ----
    const banner = $('#homeBanner');
    if (banner && STEAM_ARTICLES.length) {
        const a = STEAM_ARTICLES[0];
        const img = a.imgSteam || ('assets/heroes/' + a.imgHero);
        banner.style.background = `linear-gradient(90deg,rgba(8,9,11,.95),rgba(8,9,11,.45)), url('${img}') center/cover no-repeat`;
        banner.innerHTML = `<div class="hero-banner-content">
            <span class="hero-cat">${a.patch ? 'PATCH NOVO' : 'ÚLTIMA NOTÍCIA'} · ${esc(a.date)}</span>
            <h2 class="hero-banner-title">${esc(tituloPT(a))}</h2>
            <p class="hero-banner-desc">${esc(a.descPT || a.desc)}</p>
            <div class="hero-banner-acts">
                <button type="button" class="btn btn-lime" data-article="${esc(a.id)}">Ler agora <i class="fa-solid fa-arrow-right"></i></button>
                <button type="button" class="btn btn-dark" data-goto="noticias">Ver todas as notícias</button>
            </div>
        </div>`;
    }

    // ---- últimas notícias ----
    const hn = $('#homeNews');
    if (hn) {
        const lista = STEAM_ARTICLES.length ? STEAM_ARTICLES : NEWS;
        hn.innerHTML = lista.length
            ? lista.slice(0, 3).map(newsCardHTML).join('')
            : '<p class="muted-txt">As notícias oficiais aparecem aqui assim que o robô do GitHub rodar pela primeira vez.</p>';
    }

    // ---- feed pessoal (mains/favoritos) ----
    renderHomeFeed();
    const feed = $('#homeFeedBlock');
    if (feed) feed.addEventListener('click', (e) => {
        const b = e.target.closest('#homeFeedEdit, [data-feed-mains]');
        if (!b) return;
        pTab = 'game';
        showSection('perfil');
        renderPTabs(); renderForm();
        const wrapper = $('#profileEditor');
        if (wrapper && wrapper.classList.contains('hidden')) {
            wrapper.classList.remove('hidden');
            const title = $('#editorPerfil');
            const btn = $('#pvEdit');
            if (title) title.innerHTML = '<i class="fa-solid fa-sliders"></i> Editar perfil<button type="button" class="btn btn-dark btn-sm" id="closeEditor" aria-label="Fechar editor" style="margin-left:auto"><i class="fa-solid fa-xmark"></i></button>';
            if (btn) btn.innerHTML = '<i class="fa-solid fa-xmark"></i> Fechar editor';
            // re-attach close button listener
            const closeEditor = $('#closeEditor');
            if (closeEditor) closeEditor.addEventListener('click', (e) => { e.stopPropagation(); toggleEditor(); });
        }
        const el = $('#profileEditor'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // ---- movimento da semana (quem subiu, quem caiu) ----
    renderMovimento();

    // ---- mini painel do meta ----
    const hs = $('#homeStats');
    if (!hs) return;
    if (!temStatsReais) {
        hs.innerHTML = '<p class="muted-txt">As estatísticas reais entram aqui. Dê dois cliques em <b>atualizar-tudo.bat</b> (ou espere o robô do GitHub).</p>';
        return;
    }
    const comDados = PLAYABLE.filter(h => h.real);
    const porWin = [...comDados].sort((a, b) => (+b.win) - (+a.win));
    const porPick = [...comDados].sort((a, b) => (+b.pick) - (+a.pick));
    hs.innerHTML = `
        <div class="mini-stat">
            <h3><i class="fa-solid fa-crown"></i> Melhores do momento</h3>
            ${porWin.slice(0, 3).map((h, i) => miniStatRow(h, i + 1)).join('')}
        </div>
        <div class="mini-stat">
            <h3><i class="fa-solid fa-triangle-exclamation"></i> Estão sofrendo</h3>
            ${porWin.slice(-3).reverse().map((h, i) => miniStatRow(h, i + 1, true)).join('')}
        </div>
        <div class="mini-stat">
            <h3><i class="fa-solid fa-fire"></i> Mais escolhidos</h3>
            ${porPick.slice(0, 3).map((h, i) => miniStatRow(h, i + 1)).join('')}
        </div>
        <div class="mini-stat destaque">
            <h3><i class="fa-solid fa-database"></i> Base de dados</h3>
            <p class="mini-big">${money(STATS_INFO.partidas || 0)}</p>
            <p class="mini-sub">partidas analisadas · atualizado em ${esc(STATS_INFO.updated || '')}</p>
            <button type="button" class="btn btn-dark btn-sm" data-goto="estatisticas">Ver tabela completa <i class="fa-solid fa-arrow-right"></i></button>
        </div>`;
}

/* Home: feed "Para você" com guias, builds e notícias dos seus mains */
function renderHomeFeed() {
    const bloco = $('#homeFeedBlock'), grade = $('#homeFeed'), sub = $('#homeFeedSub'), edit = $('#homeFeedEdit');
    if (!bloco || !grade) return;
    bloco.hidden = false;
    const temMains = profile.mains.length > 0;
    const base = (temMains ? profile.mains : favs).map(heroByName).filter(h => h && !h.soon);
    if (!base.length) {
        if (sub) sub.textContent = 'Escolha seus mains para montar um feed com guias, builds e notícias que têm a ver com você.';
        if (edit) edit.innerHTML = '<i class="fa-solid fa-sliders"></i> Escolher mains';
        grade.innerHTML = '<div class="card" style="grid-column:1/-1;padding:18px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap"><span class="muted-txt">Você ainda não escolheu seus mains.</span><button type="button" class="btn btn-lime btn-sm" data-feed-mains><i class="fa-solid fa-gamepad"></i> Escolher agora</button></div>';
        return;
    }
    if (edit) edit.innerHTML = '<i class="fa-solid fa-sliders"></i> Editar mains';
    if (sub) sub.textContent = `Baseado nos seus ${temMains ? 'mains' : 'favoritos'}: ${base.map(h => h.name).join(', ')}.`;

    const recomendados = [];
    base.forEach(h => {
        const pagina = 'heroi/' + slugJS(h.name) + '.html';
        const guia = GUIDES.find(a => a.heroPage === pagina);
        if (guia) recomendados.push({ html: guiaCardHTML(guia), chave: guia.id });
        const build = BUILDS.find(a => a.heroPage === pagina);
        if (build) recomendados.push({ html: buildCardHTML(build), chave: build.id });
    });
    const noticias = (STEAM_ARTICLES.length ? STEAM_ARTICLES : NEWS).filter(a => {
        const texto = semAcento([a.title, a.titlePT, a.desc, a.descPT].filter(Boolean).join(' '));
        return base.some(h => texto.includes(semAcento(h.name)));
    });

    const itens = [], vistos = new Set();
    const add = (html, chave) => {
        if (!html || vistos.has(chave) || itens.length >= 6) return;
        vistos.add(chave);
        itens.push(html);
    };
    // deixa espaço para até 2 notícias; o resto completa com guias/builds
    recomendados.slice(0, 4).forEach(x => add(x.html, x.chave));
    noticias.slice(0, 2).forEach(a => add(newsCardHTML(a), a.id));
    recomendados.slice(4).forEach(x => add(x.html, x.chave));

    grade.innerHTML = itens.length
        ? itens.join('')
        : '<p class="muted-txt" style="grid-column:1/-1">Ainda não há conteúdo novo para os seus mains. Enquanto isso, veja as últimas notícias e os guias.</p>';
}

function miniStatRow(h, pos, ruim) {
    return `<div class="mini-row" data-hero="${esc(h.name)}" title="Ver ${esc(h.name)}">
        <span class="mini-pos">${pos}</span>
        <img src="assets/heroes/${esc(h.file)}" alt="" loading="lazy" onerror="socorroImagem(this)">
        <b>${esc(h.name)}</b>
        <span class="mini-win ${ruim ? 'ruim' : ''}">${h.win}%</span>
    </div>`;
}

/* ================= counters (quem ganha de quem) =================
   Usa os mesmos números reais do data/game-data.js (deadlock-api.com):
   para cada herói, o win rate dele contra cada inimigo, com no mínimo
   400 partidas. O site mostra os 6 melhores e os 6 piores confrontos. */
let cntHeroAtual = null;

function initCounters() {
    const sel = $('#cntHero');
    if (!sel) return;
    const g = dadosJogo();
    const cont = (g && g.contadores) || {};
    const comDados = PLAYABLE.filter(h => cont[String(apiIdDe(h.name))]);

    if (!comDados.length) {
        $('#cntPerfil').innerHTML = '<p class="muted-txt">Os confrontos entram aqui quando o robô do GitHub rodar pela primeira vez.</p>';
        $('#cntBom').innerHTML = '<p class="muted-txt">Sem dados por enquanto.</p>';
        $('#cntRuim').innerHTML = '<p class="muted-txt">Sem dados por enquanto.</p>';
        return;
    }

    sel.innerHTML = comDados.map(h => `<option value="${esc(h.name)}">${esc(h.name)}</option>`).join('');
    const salvo = store.get('cdl_cnt', '');
    cntHeroAtual = comDados.some(h => h.name === salvo) ? salvo : comDados[0].name;
    sel.value = cntHeroAtual;

    sel.addEventListener('change', () => {
        cntHeroAtual = sel.value;
        store.set('cdl_cnt', cntHeroAtual);
        renderCounters();
    });
    const sortear = $('#cntSorteia');
    if (sortear) sortear.addEventListener('click', () => {
        const h = comDados[Math.floor(Math.random() * comDados.length)];
        cntHeroAtual = h.name;
        sel.value = h.name;
        store.set('cdl_cnt', cntHeroAtual);
        renderCounters();
    });

    renderCounters();
}

function renderCounters() {
    const h = heroByName(cntHeroAtual);
    const caixa = $('#cntBom');
    if (!h || !caixa) return;
    const g = dadosJogo();
    const cont = (g && g.contadores && g.contadores[String(apiIdDe(h.name))]) || { bons: [], ruins: [] };

    $('#cntPerfil').innerHTML = `
        <img src="assets/heroes/${esc(h.file)}" alt="" onerror="socorroImagem(this)">
        <div>
            <h2>${esc(h.name)}</h2>
            <p>${esc(h.role)}${h.arch && h.arch !== '—' ? ' · ' + esc(h.arch) : ''}</p>
            <div class="hc-tags">
                <span class="tag ${tierClass(h.tier)}">Tier ${esc(h.tier)}</span>
                ${h.real ? `<span class="tag">${h.win}% de vitórias</span>` : ''}
            </div>
        </div>
        <div class="cnt-nums">
            ${h.real ? `<div class="cnt-num"><b>${h.win}%</b><small>Win rate</small></div>
            <div class="cnt-num"><b>${h.pick}%</b><small>Pick rate</small></div>` : ''}
        </div>`;

    /* a barra vai de 30% a 70% de win rate: metade = 50%, para dar
       para comparar os confrontos de relance */
    const linha = ([inimigoId, win, partidas]) => {
        const outro = heroiPorApiId(inimigoId);
        if (!outro) return '';
        const larg = Math.max(6, Math.min(100, ((win - 30) / 40) * 100));
        return `<button type="button" class="cnt-linha" data-hero="${esc(outro.name)}" title="Abrir a ficha de ${esc(outro.name)}">
            <img src="assets/heroes/${esc(outro.file)}" alt="" loading="lazy" onerror="socorroImagem(this)">
            <span class="cnt-quem">
                <b>${esc(outro.name)}</b>
                <small>${money(partidas)} partidas contra ele</small>
                <span class="cnt-barra"><i style="width:${larg.toFixed(1)}%"></i></span>
            </span>
            <span class="cnt-wr">${Number(win).toFixed(1)}%</span>
        </button>`;
    };

    const bons = (cont.bons || []).map(linha).join('');
    const ruins = (cont.ruins || []).map(linha).join('');
    caixa.innerHTML = bons || '<p class="muted-txt">Sem confronto com amostra suficiente.</p>';
    $('#cntRuim').innerHTML = ruins || '<p class="muted-txt">Sem confronto com amostra suficiente.</p>';

    const nota = $('#cntNota');
    if (nota) nota.innerHTML = `<a href="counter/${slugJS(h.name)}.html"><i class="fa-solid fa-arrow-up-right-from-square"></i> Ver a página completa dos counters de ${esc(h.name)}</a>`;

    $$('[data-hero]', $('#counters')).forEach(b => b.addEventListener('click', () => openHero(b.dataset.hero)));
}

/* ================= movimento do meta (semana a semana) =================
   O data/hero-history.js guarda o win rate de cada herói semana a semana.
   Aqui comparamos a última semana fechada com a anterior (7 dias) para
   mostrar quem está subindo e quem está caindo. Números reais. */
function renderMovimento() {
    const alvo = $('#homeMov');
    if (!alvo) return;
    const hist = dadosHist();
    const lista = [];

    if (hist && hist.herois && hist.semanas) {
        Object.keys(hist.herois).forEach(nome => {
            const h = heroByName(nome);
            if (!h || h.soon) return;
            const serie = hist.herois[nome] || [];
            const validos = [];
            serie.forEach((v, i) => { if (typeof v === 'number' && isFinite(v)) validos.push([i, v]); });
            if (validos.length < 2) return;
            const [iFim, agora] = validos[validos.length - 1];
            const [iAntes, antes] = validos[validos.length - 2];
            if (iFim - iAntes > 2) return; // buraco no histórico: comparação não vale
            lista.push({ h, agora, iFim, delta: +(agora - antes).toFixed(1) });
        });
    }

    if (!lista.length) {
        alvo.innerHTML = '<p class="muted-txt">O histórico semana a semana aparece aqui quando o robô do GitHub rodar.</p>';
        return;
    }

    const subiu = lista.filter(x => x.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 4);
    const caiu = lista.filter(x => x.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 4);
    const semana = hist.semanas[Math.max(...lista.map(x => x.iFim))] || '';

    const linha = (x, sobe) => `<div class="mov-row" data-hero="${esc(x.h.name)}" role="button" tabindex="0" title="Abrir ${esc(x.h.name)}">
        <img src="assets/heroes/${esc(x.h.file)}" alt="" loading="lazy" onerror="socorroImagem(this)">
        <b>${esc(x.h.name)}</b>
        <span class="mov-win">${x.agora.toFixed(1)}%</span>
        <span class="mov-delta">${sobe ? '+' : ''}${x.delta.toFixed(1)} p.p. ${sobe ? '↑' : '↓'}</span>
    </div>`;

    alvo.innerHTML = `
        <div class="mov-card sobe">
            <h3><i class="fa-solid fa-arrow-up"></i> Subiram</h3>
            ${subiu.length ? subiu.map(x => linha(x, true)).join('') : '<p class="muted-txt">Ninguém subiu nesta semana.</p>'}
        </div>
        <div class="mov-card cai">
            <h3><i class="fa-solid fa-arrow-down"></i> Caíram</h3>
            ${caiu.length ? caiu.map(x => linha(x, false)).join('') : '<p class="muted-txt">Ninguém caiu nesta semana.</p>'}
        </div>
        <p class="mov-nota">${semana ? `Semana de ${esc(semana)} comparada com a anterior · ` : ''}win rate dos heróis · fonte: deadlock-api.com</p>`;

    $$('[data-hero]', alvo).forEach(el => {
        el.addEventListener('click', () => openHero(el.dataset.hero));
        el.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            openHero(el.dataset.hero);
        });
    });
}

/* ================= glossário (busca) ================= */
function initGlossario() {
    const busca = $('#glossSearch');
    const lista = $('#glossList');
    if (!busca || !lista) return;
    const vazio = $('#glossEmpty');
    busca.addEventListener('input', () => {
        const q = busca.value.trim().toLowerCase();
        let achou = 0;
        $$('.glossary-item', lista).forEach(it => {
            const ok = !q || it.textContent.toLowerCase().includes(q);
            it.style.display = ok ? '' : 'none';
            if (ok) achou++;
        });
        // esconde os títulos de grupo que ficaram sem nenhum item
        let grupo = null, visiveis = 0;
        [...lista.children].forEach(el => {
            if (el.classList.contains('glossary-group')) {
                if (grupo) grupo.style.display = visiveis ? '' : 'none';
                grupo = el; visiveis = 0;
            } else if (el.classList.contains('glossary-item') && el.style.display !== 'none') {
                visiveis++;
            }
        });
        if (grupo) grupo.style.display = visiveis ? '' : 'none';
        if (vazio) vazio.hidden = achou > 0;
    });
}

/* ================= estatísticas (números reais) ================= */
const STATS_ORDENS = {
    win: ['Win rate', (a, b) => (+b.win) - (+a.win)],
    pick: ['Pick rate', (a, b) => (+b.pick) - (+a.pick)],
    partidas: ['Partidas', (a, b) => b.partidas - a.partidas],
    kda: ['KDA', (a, b) => (+b.kda) - (+a.kda)]
};
let statsOrdem = 'win';

function initStats() {
    const ordens = $('#statsOrdens');
    if (ordens && temStatsReais) {
        ordens.innerHTML = Object.entries(STATS_ORDENS)
            .map(([k, v]) => `<button class="pill ${k === statsOrdem ? 'on' : ''}" data-ordem="${k}">${v[0]}</button>`).join('');
        ordens.addEventListener('click', (e) => {
            const b = e.target.closest('[data-ordem]'); if (!b) return;
            statsOrdem = b.dataset.ordem;
            $$('.pill', ordens).forEach(p => p.classList.toggle('on', p === b));
            renderStats();
        });
    }
    document.addEventListener('click', (e) => {
        const row = e.target.closest('#statsBox .st-row');
        if (row) openHero(row.dataset.hero);
    });
    renderStats();
}

function renderStats() {
    const box = $('#statsBox');
    if (!box) return;

    if (!temStatsReais) {
        box.innerHTML = `<div class="card" style="padding:24px">
            <h2 class="pform-sec" style="margin-top:0">Ainda sem estatísticas</h2>
            <p style="color:var(--text-soft)">Os números reais são baixados pelo arquivo <code>tools/update-stats.py</code>.
            Dê dois cliques em <code>atualizar-tudo.bat</code> para buscá-los agora — ou espere: o GitHub atualiza sozinho, todo dia.</p>
        </div>`;
        return;
    }

    const info = STATS_INFO.destaques || {};
    const lista = PLAYABLE.filter(h => h.real).sort(STATS_ORDENS[statsOrdem][1]);
    const num = (v) => (v == null ? '-' : v);

    // quem o jogo mais bane (dados de data/game-data.js)
    let maisBanido = null, maisBanidoPct = null;
    const gd = dadosJogo();
    if (gd && gd.banPos && gd.ban) {
        const idTop = Object.keys(gd.banPos).find(k => gd.banPos[k] === 1);
        if (idTop) { maisBanido = heroiPorApiId(idTop); maisBanidoPct = gd.ban[idTop]; }
    }

    const cards = `<div class="stats-cards">
        <div class="card stat-card"><i class="fa-solid fa-database"></i><b>${money(STATS_INFO.partidas || 0)}</b><small>partidas analisadas</small></div>
        <div class="card stat-card ok"><i class="fa-solid fa-crown"></i><b>${esc(num(info.melhor))}</b><small>melhor win rate · ${num(info.melhor_win)}%</small></div>
        <div class="card stat-card"><i class="fa-solid fa-fire"></i><b>${esc(num(info.mais_jogado))}</b><small>mais escolhido · ${num(info.mais_jogado_pick)}%</small></div>
        <div class="card stat-card bad"><i class="fa-solid fa-triangle-exclamation"></i><b>${esc(num(info.pior))}</b><small>menor win rate · ${num(info.pior_win)}%</small></div>
        ${maisBanido ? `<div class="card stat-card bad"><i class="fa-solid fa-ban"></i><b>${esc(maisBanido.name)}</b><small>mais banido · ${maisBanidoPct}%</small></div>` : ''}
    </div>`;

    const linhas = lista.map((h, i) => {
        const largura = Math.max(6, Math.min(100, (+h.win) / 60 * 100));
        const cor = (+h.win) >= 52 ? 'ok' : ((+h.win) >= 50 ? 'warn' : 'bad');
        return `<div class="st-row" data-hero="${esc(h.name)}" title="Ver ${esc(h.name)}">
            <span class="st-pos">${i + 1}</span>
            <span class="st-hero"><img src="assets/heroes/${esc(h.file)}" alt="" loading="lazy" onerror="socorroImagem(this)"><b>${esc(h.name)}</b></span>
            <span class="st-tier"><span class="tag ${tierClass(h.tier)}">${esc(h.tier)}</span></span>
            <span class="st-num">${money(h.partidas)}</span>
            <span class="st-win"><i class="${cor}" style="width:${largura}%"></i><em>${h.win}%</em></span>
            <span class="st-num">${pickTxt(h.pick)}</span>
            <span class="st-num">${h.kda}</span>
        </div>`;
    }).join('');

    box.innerHTML = cards + `
        <div class="stats-table">
            <div class="st-head">
                <span>#</span><span>Herói</span><span>Tier</span><span>Partidas</span>
                <span>Win rate</span><span>Pick</span><span>KDA</span>
            </div>
            ${linhas}
        </div>
        <p class="stat-fonte"><i class="fa-solid fa-chart-simple"></i>
            Números reais de partidas, via <b>deadlock-api.com</b> · atualizado em <b>${esc(STATS_INFO.updated || '')}</b>.
            Clique em um herói para ver a ficha completa.
        </p>`;
}

/* ================= mapa ================= */
/* Desenho esquemático montado a partir do mapa real (The Cursed Apple),
   na posição do minimapa de quem joga no time Âmbar: a sua base embaixo,
   a inimiga em cima e as 3 rotas do jogo no meio —
     York (amarela, lateral) · Broadway (azul, meio) · Greenwich (verde, lateral)
   Em volta ficam os 4 distritos (a "selva") e, no centro, o Midboss.
   Não é o mapa oficial: é um desenho para orientar quem está começando. */
const MAP_CORES = {
    york: '#f5c84c',
    broadway: '#4b9fe8',
    greenwich: '#4ed17a',
    amber: '#ff9f43',
    sapphire: '#58b6ff',
    midboss: '#b388ff',
    selva: '#6f9457'
};

const MAP_ROTAS = [
    {
        id: 'york', nome: 'YORK · AMARELA', cor: MAP_CORES.york,
        d: 'M395,560 C280,560 225,480 225,325 C225,170 280,85 395,85',
        lx: 225, ly: 325, giro: -90, trama: '0.1 12'
    },
    {
        id: 'broadway', nome: 'BROADWAY · AZUL', cor: MAP_CORES.broadway,
        d: 'M450,560 L450,85',
        lx: 450, ly: 124, giro: 0, trama: ''
    },
    {
        id: 'greenwich', nome: 'GREENWICH · VERDE', cor: MAP_CORES.greenwich,
        d: 'M505,560 C620,560 675,480 675,325 C675,170 620,85 505,85',
        lx: 675, ly: 325, giro: -90, trama: '16 11'
    }
];

/* guardiões e walkers ficam nos mesmos lugares em toda rota: 2 perto da
   sua base (âmbar) e 2 perto da base inimiga (safira) */
const MAP_MARCAS = [
    { f: 0.16, tipo: 'walker', lado: 'amber' },
    { f: 0.30, tipo: 'guardian', lado: 'amber' },
    { f: 0.70, tipo: 'guardian', lado: 'sapphire' },
    { f: 0.84, tipo: 'walker', lado: 'sapphire' }
];

const MAP_BASES = [
    { id: 'amber', nome: 'BASE ÂMBAR', cor: MAP_CORES.amber, x: 450, y: 585, ly: 648 },
    { id: 'sapphire', nome: 'BASE SAFIRA', cor: MAP_CORES.sapphire, x: 450, y: 65, ly: 18 }
];

const MAP_DISTRITOS = [
    { x: 330, y: 202, n: 'PRAÇA' },
    { x: 575, y: 202, n: 'TEATRO' },
    { x: 330, y: 450, n: 'LOTE ASSOMBRADO' },
    { x: 575, y: 450, n: 'CHINATOWN' }
];

const MAP_INFO = {
    york: {
        n: 'York — rota amarela', tag: 'Rota lateral', ico: 'fa-route', cor: MAP_CORES.york,
        d: 'A rota da esquerda (no minimapa do time Âmbar). Zona industrial, com docas, fábricas e a Bolsa. São 3 trechos: Stock Exchange, Shipyard Docks e Fairfax Factories.',
        dicas: ['A Soul Urn nasce primeiro nesta rota.', 'O Unstable Rift (evento de captura) também pode cair aqui.'],
        ir: { secao: 'herois', texto: 'Ver heróis' }
    },
    broadway: {
        n: 'Broadway — rota azul', tag: 'Rota do meio', ico: 'fa-route', cor: MAP_CORES.broadway,
        d: 'A rota do meio e a mais curta: caminho direto entre as bases. Passa pela Times Square e o Midboss fica no esgoto logo abaixo dela.',
        dicas: ['Quem domina o meio chega primeiro nos objetivos.', 'É a rota mais disputada do jogo — espere companhia.'],
        ir: { secao: 'herois', texto: 'Ver heróis' }
    },
    greenwich: {
        n: 'Greenwich — rota verde', tag: 'Rota lateral', ico: 'fa-route', cor: MAP_CORES.greenwich,
        d: 'A rota da direita (também chamada de Park). Tomada por plantas, com a Umbria University e o Central Park. Também tem 3 trechos.',
        dicas: ['O Unstable Rift pode nascer aqui.', 'A Soul Urn que nasce na York tem que ser entregue aqui.'],
        ir: { secao: 'herois', texto: 'Ver heróis' }
    },
    amber: {
        n: 'Base Âmbar', tag: 'Sua base', ico: 'fa-house-chimney', cor: MAP_CORES.amber,
        d: 'Base do time laranja (The Hidden King). Aqui ficam o Patron, 2 Shrines, 6 Base Guardians e a sala de respawn, com loja e fonte de cura.',
        dicas: ['Derrube as 2 Shrines antes de atacar o Patron.', 'A fonte cura 6% da vida + 60 por segundo.'],
        ir: { secao: 'guias', texto: 'Ver guias' }
    },
    sapphire: {
        n: 'Base Safira', tag: 'Base inimiga', ico: 'fa-house-chimney', cor: MAP_CORES.sapphire,
        d: 'Base do time azul (The Archmother). Derrubar o Patron dela é o que encerra a partida (The Ritual).',
        dicas: ['Os Base Guardians protegem a entrada.', 'Na sala de respawn há 4 torres: não entre sozinho.'],
        ir: { secao: 'guias', texto: 'Ver guias' }
    },
    midboss: {
        n: 'Midboss', tag: 'Objetivo central', ico: 'fa-dragon', cor: MAP_CORES.midboss,
        d: 'Fica no esgoto no centro do mapa, embaixo da Broadway. Ao morrer deixa o Rejuvenator: quem pega ganha 3 cargas que ressuscitam aliados.',
        dicas: ['Ele tem escudo que regenera e um laser que machuca muito.', 'Ressurge 7, 6 e depois 5 minutos após cada morte.'],
        ir: { secao: 'estatisticas', texto: 'Ver estatísticas' }
    },
    selva: {
        n: 'Selva e distritos', tag: 'Jungle', ico: 'fa-tree', cor: MAP_CORES.selva,
        d: 'Os 4 distritos entre as rotas: Lote Assombrado e Chinatown (lado Âmbar), Praça e Teatro (lado Safira). Sem torres e sem tropas — só Haunts (neutros) e saque.',
        dicas: ['São 4 acampamentos fáceis, 22 médios e 12 difíceis.', '4 teleporters ligados em pares atravessam o mapa.'],
        ir: { secao: 'guias', texto: 'Ver guias' }
    }
};
function initMap() {
    /* o "trama" é a marcação no meio da pista: pontilhada na York, contínua
       na Broadway e tracejada na Greenwich. Serve para quem não distingue
       as cores (daltonismo) continuar sabendo qual rota é qual. */
    const rotas = MAP_ROTAS.map(r => `
        <g class="map-zone mg-rota" data-area="${r.id}" role="button" tabindex="0" aria-label="${r.nome}">
            <path d="${r.d}" fill="none" stroke="transparent" stroke-width="46" stroke-linecap="round"></path>
            <path d="${r.d}" fill="none" stroke="#0a0a10" stroke-width="34" stroke-linecap="round"></path>
            <path class="mg-estrada" data-rota="${r.id}" d="${r.d}" fill="none" stroke="${r.cor}" stroke-width="22" stroke-linecap="round"></path>
            <path class="mg-trama" d="${r.d}" fill="none" stroke="#0a0a10" stroke-width="4" stroke-linecap="round" stroke-opacity=".55"${r.trama ? ` stroke-dasharray="${r.trama}"` : ''}></path>
            <path class="zone-shape mg-fluxo" d="${r.d}" fill="none" stroke="${r.cor}" stroke-width="2.5" stroke-dasharray="9 13" stroke-linecap="round"></path>
            <text x="${r.lx}" y="${r.ly}" class="mg-rotulo" text-anchor="middle"${r.giro ? ` transform="rotate(${r.giro} ${r.lx} ${r.ly})"` : ''}>${r.nome}</text>
            <g class="mg-objetivos" data-rota="${r.id}"></g>
        </g>`).join('');

    const bases = MAP_BASES.map(b => `
        <g class="map-zone" data-area="${b.id}" role="button" tabindex="0" aria-label="${b.nome}" style="color:${b.cor}">
            <rect x="${b.x - 95}" y="${b.y - 40}" width="190" height="80" rx="18" fill="#0c0d14" fill-opacity=".9" stroke="${b.cor}" stroke-opacity=".45" stroke-width="2"></rect>
            <rect x="${b.x - 52}" y="${b.y - 8}" width="16" height="16" rx="4" fill="#0b0b12" stroke="${b.cor}" stroke-opacity=".8" stroke-width="2"></rect>
            <rect x="${b.x + 36}" y="${b.y - 8}" width="16" height="16" rx="4" fill="#0b0b12" stroke="${b.cor}" stroke-opacity=".8" stroke-width="2"></rect>
            <rect class="zone-shape" x="${b.x - 15}" y="${b.y - 15}" width="30" height="30" rx="8" fill="${b.cor}" fill-opacity=".22" stroke="currentColor" stroke-width="2.5" transform="rotate(45 ${b.x} ${b.y})"></rect>
            <text x="${b.x}" y="${b.ly}" class="mg-rotulo" text-anchor="middle">${b.nome}</text>
        </g>`).join('');

    const selva = `
        <g class="map-zone mg-selva-zona" data-area="selva" role="button" tabindex="0" aria-label="Selva e distritos Praça Teatro Lote Assombrado Chinatown">
            <circle cx="450" cy="325" r="247" fill="#0a0a10" fill-opacity=".001"></circle>
            ${MAP_DISTRITOS.map(d => `
                <g class="mg-distrito">
                    <path d="M${d.x} ${d.y - 32} l6 10 h-12 z" fill="${MAP_CORES.selva}" opacity=".8"></path>
                    <rect x="${d.x - 1.5}" y="${d.y - 23}" width="3" height="5" rx="1" fill="${MAP_CORES.selva}" opacity=".6"></rect>
                    <text x="${d.x}" y="${d.y}" class="mg-rotulo-2" text-anchor="middle" aria-hidden="true">${d.n}</text>
                </g>`).join('')}
        </g>`;

    $('#mapBox').innerHTML = `<svg viewBox="0 0 900 660" role="img" aria-label="Mapa esquemático do Deadlock na visão do time Âmbar: as rotas York (amarela), Broadway (azul) e Greenwich (verde) ligando as duas bases, a selva em volta e o Midboss no centro.">
        <defs>
            <radialGradient id="mgFundo" cx="50%" cy="46%" r="75%">
                <stop offset="0" stop-color="#16171f"></stop>
                <stop offset="1" stop-color="#07070c"></stop>
            </radialGradient>
            <linearGradient id="mgArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#14151e"></stop>
                <stop offset="1" stop-color="#0b0c12"></stop>
            </linearGradient>
            <pattern id="mgCidade" width="46" height="46" patternUnits="userSpaceOnUse">
                <rect x="6" y="8" width="14" height="10" rx="2" fill="#ffffff" opacity=".05"></rect>
                <rect x="27" y="24" width="10" height="12" rx="2" fill="#ffffff" opacity=".04"></rect>
                <rect x="40" y="6" width="8" height="8" rx="2" fill="#ffffff" opacity=".035"></rect>
                <rect x="14" y="31" width="9" height="7" rx="2" fill="#ffffff" opacity=".035"></rect>
            </pattern>
            <filter id="mgBrilho" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="9" result="borrao"></feGaussianBlur>
                <feMerge><feMergeNode in="borrao"></feMergeNode><feMergeNode in="SourceGraphic"></feMergeNode></feMerge>
            </filter>
        </defs>

        <rect width="900" height="660" rx="18" fill="url(#mgFundo)"></rect>
        <rect x="7.5" y="7.5" width="885" height="645" rx="15" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="1.5"></rect>

        <!-- a ilha (The Cursed Apple) -->
        <circle cx="450" cy="325" r="250" fill="url(#mgArea)" stroke="rgba(255,255,255,.09)" stroke-width="2"></circle>
        <circle cx="450" cy="325" r="250" fill="url(#mgCidade)"></circle>
        <circle cx="450" cy="325" r="240" fill="none" stroke="rgba(255,255,255,.035)" stroke-width="1.5"></circle>

        ${selva}
        ${rotas}

        <!-- Midboss, no esgoto embaixo da Broadway -->
        <g class="map-zone" data-area="midboss" role="button" tabindex="0" aria-label="Midboss" style="color:${MAP_CORES.midboss}">
            <circle cx="450" cy="325" r="42" fill="#8b5cf6" opacity=".26" filter="url(#mgBrilho)"></circle>
            <circle class="map-halo" cx="450" cy="325" r="72" fill="#8b5cf6"></circle>
            <circle class="map-pulso" cx="450" cy="325" r="48" fill="none" stroke="#8b5cf6" stroke-opacity=".5" stroke-width="2" stroke-dasharray="3 9"></circle>
            <circle class="zone-shape" cx="450" cy="325" r="34" fill="#0b0b12" fill-opacity=".94" stroke="currentColor" stroke-width="2.5"></circle>
            <path d="M450 311 l5.4 11 12.1 1.8 -8.8 8.5 2.1 12 -10.8 -5.7 -10.8 5.7 2.1 -12 -8.8 -8.5 12.1 -1.8 Z" fill="#c4b5fd"></path>
            <text x="450" y="398" class="mg-rotulo" text-anchor="middle">MIDBOSS</text>
        </g>

        ${bases}
    </svg>`;

    const caixa = $('#mapBox');

    /* guardiões (losango) e walkers (quadrado) de cada lado, calculados
       em cima do próprio traço da rota para ficarem sempre na pista */
    caixa.querySelectorAll('.mg-rota').forEach(g => {
        const caminho = g.querySelector('.mg-estrada');
        const alvo = g.querySelector('.mg-objetivos');
        const L = caminho.getTotalLength();
        alvo.innerHTML = MAP_MARCAS.map(m => {
            const pt = caminho.getPointAtLength(L * m.f);
            const c = m.lado === 'amber' ? MAP_CORES.amber : MAP_CORES.sapphire;
            const x = Math.round(pt.x * 10) / 10;
            const y = Math.round(pt.y * 10) / 10;
            const dentro = m.tipo === 'guardian'
                ? `<path d="M${x} ${y - 4.5} L${x + 4.5} ${y} L${x} ${y + 4.5} L${x - 4.5} ${y} Z" fill="${c}"></path>`
                : `<path d="M${x - 3.5} ${y - 3.5} h7 v7 h-7 Z" fill="${c}"></path>`;
            return `<g class="mg-marca"><circle cx="${x}" cy="${y}" r="9.5" fill="#0b0b12" fill-opacity=".92" stroke="${c}" stroke-width="2"></circle>${dentro}</g>`;
        }).join('');
    });

    caixa.addEventListener('click', (e) => {
        const z = e.target.closest('.map-zone'); if (!z) return;
        setMapArea(z.dataset.area);
    });
    caixa.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const z = e.target.closest('.map-zone'); if (!z) return;
        e.preventDefault();
        setMapArea(z.dataset.area);
    });

    renderDuelosRota();
    setMapArea('broadway');
}

/* números reais do site (data/hero-analytics.js): o confronto de rota mais
   difícil de cada herói — a lista "rota" vem do pior para o melhor duelo */
function renderDuelosRota() {
    const alvo = $('#mapDuelos'); if (!alvo) return;
    const dados = window.HERO_ANALYTICS;
    if (!dados || !dados.herois) { alvo.innerHTML = ''; return; }
    const lista = [];
    Object.keys(dados.herois).forEach(slug => {
        const linhas = (dados.herois[slug] || {}).rota || [];
        if (!linhas.length) return;
        const hero = HEROES.find(h => slugJS(h.name) === slug);
        const pior = linhas[0];
        const inimigo = heroiPorApiId(pior[0]);
        const partidas = Number(pior[2]) || 0;
        if (!hero || !inimigo || partidas < 800) return;
        lista.push({ hero, inimigo, pct: Number(pior[1]) || 0, partidas });
    });
    lista.sort((a, b) => a.pct - b.pct);
    alvo.innerHTML = lista.slice(0, 5).map(d => `
        <button type="button" class="map-duelo" data-heroi="${esc(d.hero.name)}">
            <img src="assets/heroes/${esc(d.hero.file)}" alt="${esc(d.hero.name)}" loading="lazy">
            <span>
                <b>${esc(d.hero.name)}</b>
                <small>${d.pct.toFixed(1).replace('.', ',')}% vs ${esc(d.inimigo.name)}</small>
                <small class="map-duelo-n">${d.partidas.toLocaleString('pt-BR')} duelos de rota</small>
            </span>
        </button>`).join('');
    alvo.onclick = (e) => {
        const b = e.target.closest('[data-heroi]'); if (!b) return;
        openHero(b.dataset.heroi);
    };
}

function setMapArea(id) {
    document.querySelectorAll('#mapBox .map-zone').forEach(z => z.classList.toggle('active', z.dataset.area === id));
    const info = MAP_INFO[id]; if (!info) return;
    const dicas = (info.dicas || []).map(d => `<li><i class="fa-solid fa-check"></i><span>${esc(d)}</span></li>`).join('');
    const botao = info.ir
        ? `<button type="button" class="btn btn-dark btn-sm" data-goto="${esc(info.ir.secao)}"><i class="fa-solid fa-arrow-right"></i> ${esc(info.ir.texto)}</button>`
        : '';
    $('#mapInfo').innerHTML = `
        <div class="map-info-head">
            <span class="map-info-ico" style="--c:${info.cor}"><i class="fa-solid ${info.ico}"></i></span>
            <div>
                <span class="map-info-tag" style="--c:${info.cor}"><i></i>${esc(info.tag)}</span>
                <h2>${esc(info.n)}</h2>
            </div>
        </div>
        <p>${esc(info.d)}</p>
        ${dicas ? `<ul class="map-info-dicas">${dicas}</ul>` : ''}
        ${botao}
        <p class="map-info-pe"><i class="fa-solid fa-hand-pointer"></i> Clique nas outras áreas do mapa para comparar.</p>`;
}

/* ================= começando (guia para iniciantes) =================
   Os "passos" ficam no próprio index.html; aqui só cuidamos dos heróis
   fáceis (com dados reais), do progresso salvo e dos botões de atalho. */
function initComecando() {
    const alvo = $('#guiaHerois');
    if (alvo) {
        const faceis = PLAYABLE.filter(h => h.diff === 1).slice(0, 4);
        alvo.innerHTML = faceis.length
            ? faceis.map(h => `<button type="button" class="guia-heroi" data-heroi="${esc(h.name)}">
                <img src="assets/heroes/${esc(h.file)}" alt="${esc(h.name)}" loading="lazy">
                <span><b>${esc(h.name)}</b><small>${esc(h.role)} · Fácil</small></span>
              </button>`).join('')
            : '<p class="muted-txt">Veja a lista completa na aba Heróis.</p>';
        alvo.addEventListener('click', (e) => {
            const b = e.target.closest('[data-heroi]'); if (!b) return;
            openHero(b.dataset.heroi);
        });
    }

    const chave = 'cdl_guia';
    const ler = () => {
        try {
            const v = JSON.parse(localStorage.getItem(chave) || '[]');
            return Array.isArray(v) ? v.map(String) : [];
        } catch (e) { return []; }
    };
    const salvar = (v) => { try { localStorage.setItem(chave, JSON.stringify(v)); } catch (e) {} };
    let feitos = ler();

    const atualizar = () => {
        const checks = $$('[data-check]');
        checks.forEach(b => {
            const on = feitos.includes(String(b.dataset.check));
            b.classList.toggle('on', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
            const rotulo = b.querySelector('span');
            if (rotulo) rotulo.textContent = on ? 'Feito' : 'Já entendi';
        });
        $$('.guia-passo').forEach(p => p.classList.toggle('feito', feitos.includes(String(p.dataset.passo))));
        const total = checks.length || 1;
        const pct = Math.min(100, Math.round(feitos.length / total * 100));
        if ($('#guiaPct')) $('#guiaPct').textContent = pct + '%';
        if ($('#guiaConta')) $('#guiaConta').textContent = feitos.length + ' de ' + checks.length + ' passos';
        if ($('#guiaBarra')) $('#guiaBarra').style.width = pct + '%';
    };

    document.addEventListener('click', (e) => {
        const b = e.target.closest('[data-check]'); if (!b) return;
        const id = String(b.dataset.check);
        feitos = feitos.includes(id) ? feitos.filter(x => x !== id) : feitos.concat(id);
        salvar(feitos);
        atualizar();
    });

    const reset = $('#guiaReset');
    if (reset) reset.addEventListener('click', () => {
        feitos = []; salvar(feitos); atualizar();
        showToast('Progresso do guia reiniciado.');
    });

    $$('[data-download]').forEach(b => b.addEventListener('click', () => {
        const modal = $('#downloadModal'); if (modal) openOverlay(modal);
    }));

    atualizar();
}

/* ================= eventos (datas reais) =================
   Nada de evento inventado. A lista é montada na hora com:
     - os próximos torneios de verdade (data/esports.js, da Liquipedia);
     - as datas reais das últimas atualizações do jogo (data/steam-news.js).
   O botão "Lembrar" continua guardando tudo no próprio navegador. */

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
let eventosAtuais = [];

function hojeZerado() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}

function quantoFalta(data) {
    if (!data || isNaN(data.getTime())) return '';
    const dias = Math.round((data - hojeZerado()) / 86400000);
    if (dias < 0) return 'já aconteceu';
    if (dias === 0) return 'é hoje';
    if (dias === 1) return 'é amanhã';
    return 'faltam ' + dias + ' dias';
}

function eventosReais() {
    const lista = [];
    const esp = window.ESPORTS || {};

    // 1) próximos torneios reais (vêm da Liquipedia)
    (esp.proximos || []).forEach((t, i) => {
        const quando = t.iso ? new Date(t.iso + 'T00:00:00') : null;
        lista.push({
            id: 'esp-' + (t.iso || i) + '-' + i,
            quando: quando,
            tipo: 'Torneio',
            icone: 'fa-trophy',
            titulo: t.nome,
            desc: (t.premio ? t.premio + ' de premiação' : 'Torneio de Deadlock')
                + (t.local ? ' · ' + t.local : '') + (t.times ? ' · ' + t.times + ' times' : ''),
            iso: t.iso || '',
            url: t.url || '',
            premio: t.premio || '',
            local: t.local || '',
            times: t.times || '',
            lembrar: true,
            abrir: () => { showSection('esports'); setTimeout(() => abrirEsporte('proximos', i), 150); }
        });
    });

    // 2) as últimas atualizações do jogo (datas reais do Steam)
    (typeof STEAM_ARTICLES !== 'undefined' ? STEAM_ARTICLES : [])
        .filter(a => a.patch).slice(0, 4).forEach(a => {
            lista.push({
                id: 'patch-' + a.id,
                quando: a.ts ? new Date(a.ts * 1000) : null,
                tipo: 'Atualização',
                icone: 'fa-file-pen',
                titulo: tituloPT(a),
                desc: 'Atualização publicada pela Valve no jogo',
                lembrar: false,
                abrir: () => openArticle(a.id)
            });
        });

    const hoje = hojeZerado();
    const validos = lista.filter(e => e.quando && !isNaN(e.quando.getTime()));
    const futuros = validos.filter(e => e.quando >= hoje).sort((a, b) => a.quando - b.quando);
    const passados = validos.filter(e => e.quando < hoje).sort((a, b) => b.quando - a.quando);
    return futuros.concat(passados);
}

function cartaoEventoHTML(ev) {
    const lembrado = store.get('cdl_events', []).includes(ev.id);
    const quando = quantoFalta(ev.quando);
    const futuro = quando && quando !== 'já aconteceu';
    const data = String(ev.quando.getDate()).padStart(2, '0');
    const acoes = ev.lembrar
        ? `<div class="event-actions">
            <button class="btn btn-dark event-remind ${lembrado ? 'on' : ''}" data-remind="${esc(ev.id)}">${lembrado ? '<i class="fa-solid fa-check"></i> Lembrando' : 'Lembrar'}</button>
            ${futuro ? `<button class="btn btn-dark event-cal" data-calendar="${esc(ev.id)}" title="Baixar um arquivo para adicionar este evento ao calendário"><i class="fa-regular fa-calendar-plus"></i> Calendário</button>` : ''}
        </div>`
        : '<span class="event-ver">Ler <i class="fa-solid fa-arrow-right"></i></span>';
    return `<article class="event-item ${futuro ? 'futuro' : 'passado'}" data-evento="${esc(ev.id)}" tabindex="0" role="button" title="Clique para abrir">
        <div class="event-date"><b>${data}</b><span>${MESES_CURTOS[ev.quando.getMonth()]}</span></div>
        <div class="event-body">
            <h3><i class="fa-solid ${ev.icone}"></i> ${esc(ev.titulo)}</h3>
            <p>${esc(ev.desc)} · ${esc(ev.tipo)}${quando ? ' · <b>' + esc(quando) + '</b>' : ''}</p>
        </div>
        ${acoes}
    </article>`;
}

/* ---------- calendário (.ics): funciona offline e sem servidor ----------
   Gera um arquivo que o celular/PC abre no calendário da pessoa. */
function icsEscapar(texto) {
    return String(texto == null ? '' : texto)
        .replace(/\\/g, '\\\\')
        .replace(/\r?\n/g, '\\n')
        .replace(/,/g, '\\,')
        .replace(/;/g, '\\;');
}
function icsDobrar(linha) {
    const texto = String(linha);
    if (texto.length <= 73) return texto;
    let saida = texto.slice(0, 73);
    let resto = texto.slice(73);
    while (resto.length) {
        saida += '\r\n ' + resto.slice(0, 72);
        resto = resto.slice(72);
    }
    return saida;
}
function icsDataDeIso(iso) {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? m[1] + m[2] + m[3] : '';
}
function icsDiaSeguinte(iso) {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return '';
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + 1));
    return d.toISOString().slice(0, 10).replace(/-/g, '');
}
function icsAgora() {
    return new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}
function baixarEventoCalendario(id) {
    const ev = eventosAtuais.filter(x => x.id === id)[0];
    if (!ev) return;
    const inicio = icsDataDeIso(ev.iso);
    if (!inicio) { showToast('Este evento não tem data para o calendário.', 'error'); return; }
    const url = /^https?:\/\//i.test(ev.url || '') ? ev.url : '';
    const descricao = [ev.desc, ev.tipo, url ? 'Fonte: ' + url : ''].filter(Boolean).join(' · ');
    const linhas = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Central Deadlock//Eventos//PT-BR',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        'UID:' + ev.id + '@central-deadlock',
        'DTSTAMP:' + icsAgora(),
        'DTSTART;VALUE=DATE:' + inicio,
        'DTEND;VALUE=DATE:' + icsDiaSeguinte(ev.iso),
        'SUMMARY:' + icsEscapar('Deadlock: ' + ev.titulo),
        'DESCRIPTION:' + icsEscapar(descricao),
        ...(url ? ['URL:' + url] : []),
        'END:VEVENT',
        'END:VCALENDAR'
    ];
    const conteudo = linhas.map(icsDobrar).join('\r\n') + '\r\n';
    const blob = new Blob([conteudo], { type: 'text/calendar;charset=utf-8' });
    if (typeof window.cdlTrack === 'function') window.cdlTrack('evento_calendario');
    baixarArquivo(URL.createObjectURL(blob), 'deadlock-' + slugJS(ev.titulo) + '.ics', true);
    showToast('Calendário baixado! Abra o arquivo para adicionar o evento.');
}

function abrirEvento(id) {
    const ev = eventosAtuais.filter(x => x.id === id)[0];
    if (ev && ev.abrir) ev.abrir();
}

function initEvents() {
    const caixa = $('#eventList');
    if (!caixa) return;
    renderEvents();
    caixa.addEventListener('click', (e) => {
        const cal = e.target.closest('[data-calendar]');
        if (cal) {
            e.preventDefault();
            e.stopPropagation();
            baixarEventoCalendario(cal.dataset.calendar);
            return;
        }
        const b = e.target.closest('[data-remind]');
        if (b) {
            e.stopPropagation();
            const id = b.dataset.remind;
            let list = store.get('cdl_events', []);
            list = list.includes(id) ? list.filter(x => x !== id) : [...list, id];
            store.set('cdl_events', list);
            renderEvents();
            showToast(list.includes(id) ? 'Vamos te lembrar deste evento!' : 'Lembrete removido.');
            return;
        }
        const card = e.target.closest('[data-evento]');
        if (card) abrirEvento(card.dataset.evento);
    });
    caixa.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const card = e.target.closest('[data-evento]');
        if (!card) return;
        e.preventDefault();
        abrirEvento(card.dataset.evento);
    });
}

function renderEvents() {
    const caixa = $('#eventList');
    if (!caixa) return;
    eventosAtuais = eventosReais();
    caixa.innerHTML = eventosAtuais.length
        ? eventosAtuais.map(cartaoEventoHTML).join('')
        : '<p class="items-count">Nenhuma data real por aqui agora. Assim que sair um torneio ou uma atualização nova, ela aparece nesta lista.</p>';
}

/* ================= quiz ================= */
const QUIZ = [
    {
        q: 'Como você prefere entrar nas lutas?', o: [
            { t: 'Na frente, aguentando a pancada', w: { role: 'Tanque', arch: 'Lutador' } },
            { t: 'De longe, causando dano sem parar', w: { role: 'Carry', arch: 'Assassino' } },
            { t: 'Ajudando e protegendo o time', w: { role: 'Suporte', arch: 'Místico' } },
            { t: 'Criando confusão e controlando a área', w: { role: 'Controle', arch: 'Místico' } }
        ]
    },
    {
        q: 'Qual dessas habilidades te agrada mais?', o: [
            { t: 'Ficar impossível de matar', w: { role: 'Tanque' } },
            { t: 'Escapar e reaparecer do nada', w: { arch: 'Assassino' } },
            { t: 'Curar e dar escudo nos aliados', w: { role: 'Suporte' } },
            { t: 'Prender vários inimigos de uma vez', w: { role: 'Controle' } }
        ]
    },
    {
        q: 'Quanto tempo você tem para treinar?', o: [
            { t: 'Pouco — quero algo fácil de jogar', w: { diff: 1 } },
            { t: 'Médio — gosto de aprender', w: { diff: 2 } },
            { t: 'Muito — quero um herói desafiador', w: { diff: 3 } }
        ]
    },
    {
        q: 'Qual estilo combina mais com você?', o: [
            { t: 'Tanque resistente', w: { arch: 'Lutador' } },
            { t: 'Atirador preciso', w: { arch: 'Assassino' } },
            { t: 'Místico cheio de habilidades', w: { arch: 'Místico' } },
            { t: 'Híbrido / tanto faz', w: { arch: '—' } }
        ]
    },
    {
        q: 'O time está perdendo feio. O que você faz?', o: [
            { t: 'Chamo todo mundo para uma luta decidida', w: { role: 'Controle' } },
            { t: 'Vou farmar em paz e volto forte para virar', w: { role: 'Carry' } },
            { t: 'Fico colado nos aliados para ninguém morrer', w: { role: 'Suporte' } },
            { t: 'Entro na frente para abrir espaço para o time', w: { role: 'Tanque' } }
        ]
    },
    {
        q: 'Qual parte do mapa te atrai mais?', o: [
            { t: 'As rotas laterais, no duelo 1 contra 1', w: { arch: 'Assassino', diff: 3 } },
            { t: 'O meio, no meio da confusão', w: { role: 'Controle' } },
            { t: 'A selva, farmando tranquilo', w: { role: 'Carry', diff: 1 } },
            { t: 'Onde o time precisar de mim', w: { role: 'Suporte' } }
        ]
    },
    {
        q: 'Que tipo de item você gosta de comprar?', o: [
            { t: 'Vida e resistência, para aguentar tudo', w: { role: 'Tanque' } },
            { t: 'Dano puro, para matar o mais rápido possível', w: { arch: 'Assassino' } },
            { t: 'Poder espiritual, para habilidades devastadoras', w: { arch: 'Místico' } },
            { t: 'Utilidade para o time (escudo, cura, controle)', w: { role: 'Suporte' } }
        ]
    }
];
let quizState = { i: 0, ans: [] };

function initQuiz() { quizState = { i: 0, ans: [] }; renderQuiz(); }

function renderQuiz() {
    const box = $('#quizBox');
    if (quizState.i >= QUIZ.length) { box.innerHTML = quizResultHTML(); bindQuizResult(); return; }
    const q = QUIZ[quizState.i];
    box.innerHTML = `
        <div class="quiz-progress"><i style="width:${Math.round(quizState.i / QUIZ.length * 100)}%"></i></div>
        <div class="quiz-step">Pergunta ${quizState.i + 1} de ${QUIZ.length}</div>
        <div class="quiz-q">${esc(q.q)}</div>
        <div class="quiz-opts">${q.o.map((o, k) => `<button class="quiz-opt" data-k="${k}">${esc(o.t)}</button>`).join('')}</div>`;
    box.querySelectorAll('.quiz-opt').forEach(b => b.addEventListener('click', () => {
        quizState.ans.push(q.o[+b.dataset.k].w);
        quizState.i++;
        renderQuiz();
    }));
}

function quizScores() {
    return PLAYABLE.map(h => {
        let s = 0;
        quizState.ans.forEach(w => {
            if (w.role && h.role === w.role) s += 3;
            if (w.arch && h.arch === w.arch) s += 2;
            if (w.diff && h.diff === w.diff) s += 1;
        });
        return { h, s };
    }).sort((x, y) => y.s - x.s);
}

function quizResultHTML() {
    const top = quizScores().slice(0, 3).map(x => x.h);
    return `
        <div class="quiz-step">Resultado</div>
        <div class="quiz-q">Seu herói ideal é ${esc(top[0].name)}!</div>
        <div class="quiz-result">
            ${top.map((h, i) => `<div class="qr">${pennant(h, 120)}<small>${i === 0 ? '★ Melhor combinação' : (i + 1) + 'ª opção'}</small></div>`).join('')}
        </div>
        <div class="quiz-actions">
            <button class="btn btn-lime" data-qact="open" data-hero="${esc(top[0].name)}">Ver ficha de ${esc(top[0].name)}</button>
            <button class="btn btn-dark" data-qact="redo">Refazer o quiz</button>
        </div>`;
}

function bindQuizResult() {
    const box = $('#quizBox');
    const redo = box.querySelector('[data-qact="redo"]');
    if (redo) redo.addEventListener('click', () => { quizState = { i: 0, ans: [] }; renderQuiz(); });
    const open = box.querySelector('[data-qact="open"]');
    if (open) open.addEventListener('click', () => openHero(open.dataset.hero));
}

/* ================= modais (fechar, foco preso e Esc) ================= */
const focoAnterior = new WeakMap();

function focaveisEm(el) {
    const seletor = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.prototype.filter.call(el.querySelectorAll(seletor), (x) => {
        return !x.hidden && x.getAttribute('aria-hidden') !== 'true'
            && (x.offsetWidth || x.offsetHeight || x.getClientRects().length);
    });
}

function openOverlay(el) {
    if (!el || el.classList.contains('show')) return;
    focoAnterior.set(el, document.activeElement);
    el.classList.add('show');
    if (!el.hasAttribute('role')) el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    document.body.style.overflow = 'hidden';

    /* espera a janela aparecer para levar o foco ao primeiro controle */
    setTimeout(() => {
        if (!el.classList.contains('show')) return;
        const alvo = el.querySelector('[autofocus]') || focaveisEm(el)[0] || el;
        if (alvo === el && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
        try { alvo.focus({ preventScroll: true }); } catch (e) { alvo.focus(); }
    }, 30);
}

function closeOverlay(el) {
    if (!el) return;
    const estavaAberto = el.classList.contains('show');
    el.classList.remove('show');
    el.removeAttribute('aria-modal');
    if (!document.querySelector('.modal-overlay.show')) document.body.style.overflow = '';

    /* devolve o foco para o botão que abriu a janela */
    if (estavaAberto) {
        const anterior = focoAnterior.get(el);
        focoAnterior.delete(el);
        if (anterior && document.contains(anterior)) {
            try { anterior.focus({ preventScroll: true }); } catch (e) { anterior.focus(); }
        }
    }
}

function initModals() {
    document.addEventListener('click', (e) => {
        const closeBtn = e.target.closest('[data-close]');
        if (closeBtn) { const el = document.getElementById(closeBtn.dataset.close); if (el) closeOverlay(el); return; }
        const generic = e.target.closest('.modal-close');
        if (generic) { const ov = generic.closest('.modal-overlay'); if (ov) closeOverlay(ov); return; }
        if (e.target.classList && e.target.classList.contains('modal-overlay')) closeOverlay(e.target);
    });

    document.addEventListener('keydown', (e) => {
        const abertos = $$('.modal-overlay.show');
        if (!abertos.length) return;
        const atual = abertos[abertos.length - 1];

        if (e.key === 'Escape') {
            e.preventDefault();
            closeOverlay(atual);
            return;
        }

        if (e.key !== 'Tab') return;
        const lista = focaveisEm(atual);
        if (!lista.length) {
            e.preventDefault();
            atual.focus();
            return;
        }
        const primeiro = lista[0];
        const ultimo = lista[lista.length - 1];
        const fora = !atual.contains(document.activeElement);
        if (e.shiftKey && (document.activeElement === primeiro || fora)) {
            e.preventDefault();
            ultimo.focus();
        } else if (!e.shiftKey && (document.activeElement === ultimo || fora)) {
            e.preventDefault();
            primeiro.focus();
        }
    });
}

/* ================= perfil ================= */
function bannerColors(p) { return p.banner === 'custom' ? [p.bc1, p.bc2] : (BANNERS[p.banner] || BANNERS.lima)[1]; }

/* Cada padrão do banner = uma lista de "desenhos" (camada, tamanho, posição).
   O degradê de cor entra por baixo, como última camada. Para criar um padrão
   novo, basta acrescentar uma linha aqui e outra na PATTERNS (acima). */
const PATTERN_ART = {
    grid: [
        ['linear-gradient(rgba(255,255,255,.14) 1px,transparent 1px)', '24px 24px'],
        ['linear-gradient(90deg,rgba(255,255,255,.14) 1px,transparent 1px)', '24px 24px']
    ],
    dots: [['radial-gradient(rgba(255,255,255,.32) 1.5px,transparent 1.6px)', '16px 16px']],
    dotsbig: [['radial-gradient(rgba(255,255,255,.30) 4px,transparent 4.6px)', '34px 34px']],
    diag: [['repeating-linear-gradient(45deg,rgba(255,255,255,.12) 0 2px,transparent 2px 12px)', 'auto']],
    vstripes: [['repeating-linear-gradient(90deg,rgba(255,255,255,.12) 0 2px,transparent 2px 12px)', 'auto']],
    checks: [['conic-gradient(rgba(255,255,255,.15) 25%,transparent 0 50%,rgba(255,255,255,.15) 0 75%,transparent 0)', '20px 20px']],
    diamonds: [
        ['repeating-linear-gradient(45deg,rgba(255,255,255,.10) 0 1px,transparent 1px 16px)', 'auto'],
        ['repeating-linear-gradient(-45deg,rgba(255,255,255,.10) 0 1px,transparent 1px 16px)', 'auto']
    ],
    chevron: [
        ['linear-gradient(135deg,rgba(255,255,255,.16) 25%,transparent 25%)', '18px 18px', '-9px 0'],
        ['linear-gradient(225deg,rgba(255,255,255,.16) 25%,transparent 25%)', '18px 18px', '-9px 0'],
        ['linear-gradient(315deg,rgba(255,255,255,.16) 25%,transparent 25%)', '18px 18px'],
        ['linear-gradient(45deg,rgba(255,255,255,.16) 25%,transparent 25%)', '18px 18px']
    ],
    rays: [['repeating-conic-gradient(from 0deg at 50% -20%,rgba(255,255,255,.14) 0deg 5deg,transparent 5deg 16deg)', 'auto']],
    rings: [['repeating-radial-gradient(circle at 50% 130%,rgba(255,255,255,.14) 0 1px,transparent 1px 16px)', 'auto']],
    glow: [['radial-gradient(120% 150% at 25% 0%,rgba(255,255,255,.5),rgba(255,255,255,0) 58%)', 'auto']],
    noise: [['url(data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20width=%27120%27%20height=%27120%27%3E%3Cfilter%20id=%27n%27%3E%3CfeTurbulence%20type=%27fractalNoise%27%20baseFrequency=%270.85%27%20numOctaves=%273%27%20stitchTiles=%27stitch%27/%3E%3C/filter%3E%3Crect%20width=%27120%27%20height=%27120%27%20filter=%27url%28%23n%29%27%20opacity=%270.52%27/%3E%3C/svg%3E)', '120px 120px']]
};

function bannerStyle(p) {
    if (p.bannerImg) return `background:linear-gradient(rgba(0,0,0,.18),rgba(0,0,0,.18)),url('${p.bannerImg}') center/cover no-repeat;`;
    const [a, b] = bannerColors(p);
    const base = `linear-gradient(120deg,${a},${b})`;
    const arte = PATTERN_ART[p.pattern] || [];
    const camadas = arte.map(l => l[0]).concat(base).join(',');
    const tamanhos = arte.map(l => l[1] || 'auto').concat('auto').join(',');
    const posicoes = arte.map(l => l[2] || '0 0').concat('0 0').join(',');
    return `background:${camadas};background-size:${tamanhos};background-position:${posicoes};`;
}

function shapeCss(shape) {
    if (shape === 'circle') return 'border-radius:50%;';
    if (shape === 'sharp') return 'border-radius:4px;';
    if (POLY[shape]) return 'clip-path:polygon(' + POLY[shape].map(([x, y]) => `${+(50 + 50 * x).toFixed(2)}% ${+(50 + 50 * y).toFixed(2)}%`).join(',') + ');';
    return 'border-radius:22px;';
}

function avatarInner(p) {
    if (p.av.img) return '';
    const nick = (p.nick || 'Você').trim().split(/\s+/);
    return nick.length > 1 ? (nick[0][0] + nick[1][0]).toUpperCase() : nick[0].slice(0, 2).toUpperCase();
}

/* avatar com forma + moldura (a moldura é um "aro" desenhado atrás) */
function avatarBox(size, p) {
    const shape = shapeCss(p.av.shape);
    const hasImg = !!p.av.img;
    const coresPadrao = bannerColors(p);
    const [c1, c2] = (p.av.c1 && p.av.c2) ? [p.av.c1, p.av.c2] : coresPadrao;
    const zoom = p.av.zoom || 1, px = p.av.px ?? 50, py = p.av.py ?? 50;
    const inner = hasImg
        ? `<img src="${p.av.img}" alt="" style="object-position:${px}% ${py}%;transform:scale(${zoom})">`
        : `<span class="pav-txt">${avatarInner(p)}</span>`;
    const bg = hasImg ? '#111417' : `linear-gradient(135deg,${c1},${c2})`;
    const core = `<div class="pav" style="${shape}width:${size}px;height:${size}px;font-size:${Math.round(size * 0.34)}px;background:${bg}">${inner}</div>`;
    const frame = p.av.frame;
    if (frame === 'none') return core;
    if (frame === 'double') {
        return `<div class="pav-wrap" style="${shape}background:var(--lime);padding:3px"><div class="pav-wrap" style="${shape}background:var(--card);padding:3px">${core}</div></div>`;
    }
    const f = FRAME_STYLE[frame] || { bg: 'var(--lime)' };
    const glow = f.glow ? `;filter:${f.glow}` : '';
    return `<div class="pav-wrap" style="${shape}background:${f.bg};padding:4px${glow}">${core}</div>`;
}

/* abas do editor de perfil */
let pTab = 'id', avAdjustOpen = false, showcasePickType = 'hero', perfilComparado = null, perfisComparados = [];
const PROFILE_TABS = [
    ['id', 'fa-user', 'Identidade'],
    ['game', 'fa-gamepad', 'Jogo'],
    ['avatar', 'fa-circle-user', 'Avatar'],
    ['card', 'fa-id-card', 'Cartão'],
    ['site', 'fa-gear', 'Site'],
    ['ach', 'fa-star', 'Conquistas'],
    ['data', 'fa-database', 'Dados']
];
function renderPTabs() {
    $('#ptabs').innerHTML = PROFILE_TABS.map(([k, ic, n]) =>
        `<button type="button" data-pt="${k}" class="${pTab === k ? 'on' : ''}"><i class="fa-solid ${ic}"></i> ${n}</button>`).join('');
}

/* vitrine do perfil: até 3 heróis, builds, guias ou itens escolhidos */
function showcaseItem(tipo, id) {
    tipo = String(tipo || '');
    id = String(id || '');
    if (tipo === 'hero') {
        const h = heroByName(id);
        if (!h || h.soon) return null;
        return { type: 'hero', id, nome: h.name, sub: h.role || 'Herói', img: 'assets/heroes/' + h.file, abrir: () => openHero(h.name) };
    }
    if (tipo === 'build') {
        const a = BUILDS.find(x => x.id === id);
        if (!a) return null;
        return { type: 'build', id, nome: a.title, sub: 'Build · ' + (a.role || 'Herói'), img: 'assets/heroes/' + a.img, abrir: () => openArticle(a.id) };
    }
    if (tipo === 'guide') {
        const a = GUIDES.find(x => x.id === id);
        if (!a) return null;
        return { type: 'guide', id, nome: a.title, sub: 'Guia · ' + (a.role || 'Herói'), img: 'assets/heroes/' + a.img, abrir: () => openArticle(a.id) };
    }
    if (tipo === 'item') {
        const it = itemDe(id);
        if (!it) return null;
        const tipoNome = { weapon: 'Arma', vitality: 'Vitalidade', spirit: 'Espírito' }[it.s] || '';
        return { type: 'item', id, nome: it.n || 'Item', sub: 'Item · ' + tipoNome, img: it.i || '', abrir: () => openItem(id) };
    }
    return null;
}
function showcaseNormalizado(lista) {
    if (!Array.isArray(lista)) return [];
    const vistos = new Set(), out = [];
    lista.forEach(x => {
        if (!x || typeof x !== 'object') return;
        const tipo = String(x.type || ''), id = String(x.id || '');
        if (!SHOWCASE_TIPOS.some(([k]) => k === tipo) || !id) return;
        const chave = tipo + ':' + id;
        if (vistos.has(chave) || !showcaseItem(tipo, id)) return;
        vistos.add(chave);
        out.push({ type: tipo, id });
    });
    return out.slice(0, SHOWCASE_MAX);
}
function showcaseOpcoes(tipo) {
    if (tipo === 'hero') return PLAYABLE.map(h => ({ v: h.name, n: h.name }));
    if (tipo === 'build') return BUILDS.map(a => ({ v: a.id, n: a.title }));
    if (tipo === 'guide') return GUIDES.map(a => ({ v: a.id, n: a.title }));
    if (tipo === 'item') {
        const g = dadosJogo();
        if (!g || !g.itens) return [];
        return Object.entries(g.itens)
            .map(([id, it]) => ({ v: id, n: it.n || id }))
            .sort((a, b) => a.n.localeCompare(b.n, 'pt'));
    }
    return [];
}
function showcaseOptionsHTML(tipo) {
    return showcaseOpcoes(tipo).map(x => `<option value="${esc(x.v)}">${esc(x.n)}</option>`).join('');
}
function showcaseItemHTML(x) {
    const it = showcaseItem(x.type, x.id);
    if (!it) return '';
    const img = it.img
        ? `<img src="${esc(it.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`
        : '<span class="pshowcase-ico"><i class="fa-solid fa-gem"></i></span>';
    return `<button type="button" class="pshowcase-item" data-showcase-open="${esc(it.type + ':' + it.id)}" title="Abrir ${esc(it.nome)}">${img}<span><b>${esc(it.nome)}</b><small>${esc(it.sub)}</small></span></button>`;
}
function showcaseGridHTML(p) {
    const lista = showcaseNormalizado(p && p.showcase);
    if (!lista.length) return '';
    return `<div class="pshowcase-grid">${lista.map(showcaseItemHTML).join('')}</div>`;
}
function showcaseCardBlockHTML(p) {
    const grade = showcaseGridHTML(p);
    return grade ? `<div class="pshowcase"><small>Destaques</small>${grade}</div>` : '';
}
function showcaseTexto(p) {
    return showcaseNormalizado(p && p.showcase)
        .map(x => { const it = showcaseItem(x.type, x.id); return it ? it.nome : ''; })
        .filter(Boolean).join(' · ');
}

/* builds salvas no perfil (dados reais da aba Builds) */
function savedBuildsGridHTML(p) {
    const lista = savedBuildsList(p);
    if (!lista.length) return '';
    return `<div class="psavedbuilds-list">${lista.map((a, i) =>
        `<div class="psavedbuild${i === 0 ? ' principal' : ''}" data-article="${esc(a.id)}">
            <img src="assets/heroes/${esc(a.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
            <span><b>${esc(a.title)}</b><small>${i === 0 ? '<i class="fa-solid fa-star"></i> Principal · ' : ''}${esc(a.role || 'Build')}</small></span>
            <button type="button" class="psavedbuild-png" data-id="${esc(a.id)}" aria-label="Copiar ${esc(a.title)} como imagem" title="Copiar como PNG"><i class="fa-solid fa-image"></i></button>
        </div>`).join('')}</div>`;
}
function savedBuildsCardHTML(p) {
    const grade = savedBuildsGridHTML(p);
    return grade ? `<div class="psavedbuilds"><small>Minhas builds</small>${grade}</div>` : '';
}
function savedBuildsEditorHTML(p) {
    const lista = savedBuildsList(p);
    const slots = lista.length
        ? lista.map((a, i) => `<div class="showcase-slot${i === 0 ? ' is-main' : ''}">
            <img src="assets/heroes/${esc(a.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
            <div class="showcase-slot-info"><small>${i === 0 ? '<i class="fa-solid fa-star"></i> Principal · ' : ''}${esc(a.role || 'Build')}</small><b>${esc(a.title)}</b></div>
            <div class="showcase-slot-actions">
                <button type="button" data-act="savedbuild-up" data-id="${esc(a.id)}" aria-label="Mover build para cima" title="Mover para cima" ${i === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
                <button type="button" data-act="savedbuild-down" data-id="${esc(a.id)}" aria-label="Mover build para baixo" title="Mover para baixo" ${i === lista.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
                <button type="button" data-act="savedbuild-main" data-id="${esc(a.id)}" aria-label="Tornar build principal" title="Tornar principal" ${i === 0 ? 'disabled' : ''}><i class="fa-solid fa-star"></i></button>
                <button type="button" data-act="savedbuild-copy" data-id="${esc(a.id)}" aria-label="Copiar link da build" title="Copiar link"><i class="fa-solid fa-link"></i></button>
                <button type="button" data-act="savedbuild-png" data-id="${esc(a.id)}" aria-label="Copiar build como imagem" title="Copiar como PNG"><i class="fa-solid fa-image"></i></button>
                <button type="button" data-act="savedbuild-remove" data-id="${esc(a.id)}" aria-label="Remover build" title="Remover"><i class="fa-solid fa-xmark"></i></button>
            </div>
        </div>`).join('')
        : '<p class="field-note">Nenhuma build salva ainda. Use o botão "Salvar no perfil" na aba Builds.</p>';
    return `<div class="showcase-grid">${slots}</div>
        <p class="field-note" style="margin-top:8px">A primeira build da lista é a <b>principal</b> e aparece com destaque no cartão.</p>
        <div class="showcase-add savedbuild-add">
            <label class="field">Filtrar por herói<select id="savedBuildHero">${buildHeroOptionsHTML()}</select></label>
            <label class="field">Build<select id="savedBuildPick">${savedBuildOptionsHTML()}</select></label>
            <button type="button" class="btn btn-lime" data-act="savedbuild-add" ${lista.length >= SAVED_BUILDS_MAX ? 'disabled' : ''}><i class="fa-solid fa-plus"></i> Adicionar</button>
        </div>`;
}
function saveBuildToProfile(id) {
    const a = BUILDS.find(x => x.id === id);
    if (!a) { showToast('Essa build não está disponível.', 'error'); return; }
    const lista = savedBuildsNormalizado(profile.savedBuilds);
    if (lista.includes(id)) { showToast('Essa build já está no seu perfil.'); return; }
    if (lista.length >= SAVED_BUILDS_MAX) { showToast('Seu perfil já tem ' + SAVED_BUILDS_MAX + ' builds salvas.', 'error'); return; }
    profile.savedBuilds = [...lista, id];
    touch('savedBuilds');
    commit();
    showToast('Build salva no seu perfil!');
}
function showcaseSlotHTML(x, i, total) {
    const it = showcaseItem(x.type, x.id);
    if (!it) return '';
    const img = it.img
        ? `<img src="${esc(it.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`
        : '<span class="showcase-ico"><i class="fa-solid fa-gem"></i></span>';
    return `<div class="showcase-slot">${img}
        <div class="showcase-slot-info"><small>${esc(it.sub)}</small><b>${esc(it.nome)}</b></div>
        <div class="showcase-slot-actions">
            <button type="button" data-act="showcase-up" data-index="${i}" aria-label="Mover para cima" ${i === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
            <button type="button" data-act="showcase-down" data-index="${i}" aria-label="Mover para baixo" ${i === total - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
            <button type="button" data-act="showcase-remove" data-index="${i}" aria-label="Remover destaque"><i class="fa-solid fa-xmark"></i></button>
        </div>
    </div>`;
}
function showcaseEditorHTML(p) {
    const lista = showcaseNormalizado(p.showcase);
    const slots = lista.length
        ? lista.map((x, i) => showcaseSlotHTML(x, i, lista.length)).join('')
        : '<p class="field-note">Nenhum destaque ainda. Escolha um conteúdo abaixo.</p>';
    const tipos = SHOWCASE_TIPOS.map(([k, n]) => `<option value="${k}" ${showcasePickType === k ? 'selected' : ''}>${n}</option>`).join('');
    const opcoes = showcaseOptionsHTML(showcasePickType);
    return `<div class="pform-sec">Vitrine do perfil (até ${SHOWCASE_MAX})</div>
        <p class="field-note">Escolha até ${SHOWCASE_MAX} conteúdos para aparecer no seu cartão e no perfil compartilhado.</p>
        <div class="showcase-grid">${slots}</div>
        <div class="showcase-add">
            <label class="field">Tipo<select id="showcaseType">${tipos}</select></label>
            <label class="field">Conteúdo<select id="showcasePick">${opcoes}</select></label>
            <button type="button" class="btn btn-lime" data-act="showcase-add" ${opcoes ? '' : 'disabled'}><i class="fa-solid fa-plus"></i> Adicionar</button>
        </div>`;
}

/* cartão do jogador (pré-visualização e link compartilhado) */
function profileLinksHTML(p) {
    const lk = socialLinksList(p), c = customLink(p);
    if (!lk.length && !c) return '';
    const fixos = lk.map(([k, v, url, icon]) =>
        `<a class="plink-social" href="${esc(url)}" target="_blank" rel="noopener noreferrer" data-external-link title="Abrir ${esc(k)} em outra aba - site externo"><i class="${esc(icon)}"></i> ${esc(k)}: <b>${esc(v)}</b></a>`).join('');
    const custom = c
        ? `<a class="plink-custom" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer" data-external-link title="Abre em outra aba - site externo"><i class="${esc(c.icon)}"></i> ${esc(c.label)} <i class="fa-solid fa-arrow-up-right-from-square"></i></a>`
        : '';
    return `<div class="plinks">${fixos}${custom}</div>`;
}
function profileCardHTML(p) {
    const mains = p.mains.map(heroByName).filter(Boolean);
    const lv = nivelCompartilhadoDe(p) || (p === profile ? level() : null);
    const priv = privacidade(p);
    const done = ACH.filter(x => x.p() >= x.max).length;
    return `<div class="pcard">
        <div class="pban" style="${bannerStyle(p)}"></div>
        <div class="pbody">
            <div class="pav-holder">${avatarBox(96, p)}</div>
            <h2>${esc(p.nick || 'Seu apelido')}${verificadoHTML(p)}</h2>
            ${badgesHTML(p)}
            ${priv.achievements && done > 0 ? `
                <div class="pv-ach" style="margin:8px 0">${ACH.map((x, i) => {
                    const v = Math.min(x.p(), x.max), ok = v >= x.max;
                    const pct = Math.round(v / x.max * 100);
                    return `<div class="ach-b ${ok ? 'on' : ''}" title="${esc(x.n)}: ${esc(x.d)}">
                        <span class="ach-badge"><i class="fa-solid ${ok ? 'fa-check' : 'fa-lock'}"></i></span>
                        <span class="ach-medal"><i class="fa-solid ${ACH_ICON[i]}"></i></span>
                        <span class="ach-name">${esc(x.n)}</span>
                        ${ok
                            ? '<span class="ach-prog">Concluída</span>'
                            : `<span class="ach-prog">${v}/${x.max}</span><span class="ach-track"><i style="width:${pct}%"></i></span>`}
                    </div>`;
                }).join('')}</div>` : ''}
            ${p.pronouns ? `<div style="color:var(--text-faint);font-size:12.5px;margin-bottom:4px">${esc(p.pronouns)}</div>` : ''}
            ${p.status ? `<div class="pstatus-txt">“${esc(p.status)}”</div>` : ''}
            <div class="prow">
                <span class="tag acc">${esc(p.title || 'Jogador')}</span>
                ${priv.level && lv ? `<span class="tag">Nível ${lv.n} · ${rankName(lv.n)}</span>` : ''}
                ${p.region ? `<span class="tag cy">${esc(p.region)}</span>` : ''}
                ${p.lfg ? '<span class="tag vio">Procurando time</span>' : ''}
            </div>
            <p class="pbio">${esc(p.bio || 'Escreva uma bio para aparecer aqui.')}</p>
            ${mains.length ? `<div class="pmains">${mains.map((h, i) => `<div class="pm">${pennant(h, 74)}<small>${i === 0 ? 'Principal' : (i + 1) + 'º'}</small></div>`).join('')}</div>` : ''}
            ${showcaseCardBlockHTML(p)}
            ${savedBuildsCardHTML(p)}
            ${priv.links ? profileLinksHTML(p) : ''}
            <div class="plvl"><span>${esc(p.id)}</span>${priv.level && lv ? `<span>${lv.xp} XP</span>` : ''}</div>
        </div>
    </div>`;
}
function renderSideCard() { $('#pprev').innerHTML = profileCardHTML(profile); }

/* perfil grande (topo da aba Perfil) */
function renderProfileView() {
    const p = profile, lv = level();
    const priv = privacidade(p);
    const mains = p.mains.map(heroByName).filter(Boolean);
    const showGrid = showcaseGridHTML(p);
    const buildsGrid = savedBuildsGridHTML(p);
    const done = ACH.filter(x => x.p() >= x.max).length;
    const seen = stats.heroesSeen.filter(n => !HEROES_SOON.includes(n)).length;
    const tile = (n, l) => `<div class="pv-t"><b>${n}</b><span>${l}</span></div>`;
    const links = priv.links ? profileLinksHTML(p) : '';
    const levelTag = priv.level ? `<span class="tag">Nível ${lv.n} · ${rankName(lv.n)}</span>` : '';
    const levelSection = priv.level ? `
            <section class="card pv-sec">
                <div style="display:flex;justify-content:space-between;align-items:baseline">
                    <h2 style="margin:0">Nível ${lv.n} · ${rankName(lv.n)}</h2>
                    <span class="muted-txt" style="font-size:13px">${lv.xp} XP</span>
                </div>
                <div class="bar"><i style="width:${Math.round(lv.cur / lv.next * 100)}%"></i></div>
                <p class="muted-txt" style="font-size:13px">Faltam ${lv.next - lv.cur} XP para o nível ${lv.n + 1}.</p>
            </section>` : '';
    const activitySection = priv.activity ? `
            <section class="card pv-sec">
                <h2>Atividade</h2>
                <div class="pv-tiles">
                    ${tile(Object.keys(stats.visited).length, 'páginas')}
                    ${tile(seen + '/' + PLAYABLE.length, 'heróis vistos')}
                    ${tile(favs.length, 'favoritos')}
                    ${priv.achievements ? tile(done + '/' + ACH.length, 'conquistas') : ''}
                </div>
            </section>` : '';
    const achievementsSection = priv.achievements ? `
            <section class="card pv-sec">
                <div style="display:flex;justify-content:space-between;align-items:baseline">
                    <h2 style="margin:0">Conquistas</h2>
                    <span class="muted-txt" style="font-size:13px">${done}/${ACH.length}</span>
                </div>
                <div class="pv-ach">${ACH.map((x, i) => {
                    const v = Math.min(x.p(), x.max), ok = v >= x.max;
                    const pct = Math.round(v / x.max * 100);
                    return `<div class="ach-b ${ok ? 'on' : ''}" title="${esc(x.n)}: ${esc(x.d)}">
                        <span class="ach-badge"><i class="fa-solid ${ok ? 'fa-check' : 'fa-lock'}"></i></span>
                        <span class="ach-medal"><i class="fa-solid ${ACH_ICON[i]}"></i></span>
                        <span class="ach-name">${esc(x.n)}</span>
                        ${ok
                            ? '<span class="ach-prog">Concluída</span>'
                            : `<span class="ach-prog">${v}/${x.max}</span><span class="ach-track"><i style="width:${pct}%"></i></span>`}
                    </div>`;
                }).join('')}</div>
            </section>` : '';

    $('#pvBan').setAttribute('style', bannerStyle(p));
    $('#pvAv').innerHTML = avatarBox(112, p);
    $('#pvId').innerHTML = `
        <h1>${esc(p.nick || 'Seu apelido')}${verificadoHTML(p, false)}${p.pronouns ? `<small>${esc(p.pronouns)}</small>` : ''}</h1>
        ${badgesHTML(p, false)}
        <div class="prow" style="margin:10px 0 6px">
            <span class="tag acc">${esc(p.title || 'Jogador')}</span>
            ${levelTag}
            ${p.region ? `<span class="tag cy">${esc(p.region)}</span>` : ''}
            ${p.lfg ? '<span class="tag vio">Procurando time</span>' : ''}
        </div>
        ${p.status ? `<div class="pstatus-txt">“${esc(p.status)}”</div>` : ''}`;
    $('#pvGrid').innerHTML = `
        <div class="pv-col">
            <section class="card pv-sec">
                <h2>Sobre</h2>
                <p class="muted-txt">${esc(p.bio || 'Sem bio ainda.')}</p>
                ${p.avail ? `<p class="muted-txt" style="font-size:13px">Disponível: <b style="color:var(--text)">${esc(p.avail)}</b></p>` : ''}
                ${links}
            </section>
            <section class="card pv-sec">
                <h2>Heróis principais</h2>
                ${mains.length
                    ? `<div class="pv-mains">${mains.map((h, i) => `<div class="pm">${pennant(h, 132)}<small>${i === 0 ? '★ Principal' : (i + 1) + 'º herói'}</small></div>`).join('')}</div>`
                    : `<p class="muted-txt">Nenhum herói escolhido. <button type="button" class="linkbtn" data-goto="game">Escolher agora</button></p>`}
            </section>
            ${buildsGrid ? `<section class="card pv-sec"><h2>Minhas builds</h2>${buildsGrid}</section>` : ''}
        </div>
        <div class="pv-col">
            ${levelSection}
            ${activitySection}
            ${achievementsSection}
        </div>`;
}

/* blocos da aba Conquistas */
function levelBlockHTML() {
    const lv = level();
    return `<div style="display:flex;justify-content:space-between;align-items:baseline">
        <b style="font-family:var(--font-ui)">Nível ${lv.n} · ${rankName(lv.n)}</b>
        <span style="color:var(--text-faint);font-size:12.5px">${lv.xp} XP</span></div>
        <div class="bar"><i style="width:${Math.round(lv.cur / lv.next * 100)}%"></i></div>
        <p style="color:var(--text-faint);font-size:12.5px">Faltam ${lv.next - lv.cur} XP para o nível ${lv.n + 1}. Ganhe XP visitando páginas, abrindo heróis, favoritando e personalizando o perfil.</p>`;
}
function activityBlockHTML() {
    const seen = stats.heroesSeen.filter(n => !HEROES_SOON.includes(n)).length;
    const done = ACH.filter(x => x.p() >= x.max).length;
    const tile = (n, l) => `<div class="pv-t"><b>${n}</b><span>${l}</span></div>`;
    return `<div class="pv-tiles">
        ${tile(Object.keys(stats.visited).length, 'páginas')}
        ${tile(seen + '/' + PLAYABLE.length, 'heróis vistos')}
        ${tile(favs.length, 'favoritos')}
        ${tile(done + '/' + ACH.length, 'conquistas')}
        ${tile(level().n, 'nível')}
        ${tile(stats.heroesSeen.length, 'heróis abertos')}</div>`;
}
function achBlockHTML() {
    const done = ACH.filter(x => x.p() >= x.max).length;
    return `<div style="color:var(--text-faint);font-size:12.5px;margin-bottom:12px">${done}/${ACH.length} desbloqueadas</div>
        <div class="ach-list">${ACH.map((x, i) => {
            const v = Math.min(x.p(), x.max), ok = v >= x.max;
            const pct = Math.round(v / x.max * 100);
            return `<div class="ach ${ok ? 'on' : ''}">
                <span class="ic"><i class="fa-solid ${ACH_ICON[i]}"></i></span>
                <div class="ach-info">
                    <b>${esc(x.n)}</b>
                    <div>${esc(x.d)}</div>
                    ${ok ? '' : `<div class="ach-track" style="margin-top:7px"><i style="width:${pct}%"></i></div>`}
                </div>
                <span class="ach-flag">${ok ? '<i class="fa-solid fa-check"></i>' : `${v}/${x.max}`}</span>
            </div>`;
        }).join('')}</div>`;
}

function updateMeter() {
    const p = profile;
    const checks = [
        !!p.nick, !!p.bio, !!p.status, p.title !== 'Jogador', p.mains.length > 0,
        !!(linksListTodos(p).length), !!p.av.img,
        (p.banner !== 'lima' || p.pattern !== 'none' || !!p.bannerImg), p.accent !== 'auto'
    ];
    const pct = Math.round(checks.filter(Boolean).length / checks.length * 100);
    const t = $('#pmtxt'), b = $('#pmbar');
    if (t) t.textContent = `Perfil ${pct}% completo`;
    if (b) b.style.width = pct + '%';
}

function renderProfileUI() {
    renderPTabs();
    renderSideCard();
    renderProfileView();
    renderForm();
    updateChip();
    updateMeter();
}

function renderForm() {
    const p = profile, form = $('#pform');
    form.className = 'card' + (pTab === 'id' ? ' cols' : '');
    const sel = (list, cur) => list.map(v => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(v)}</option>`).join('');
    const swatches = Object.entries(BANNERS).filter(([k]) => k !== 'custom').map(([k, [nm, [c1, c2]]]) =>
        `<button type="button" class="sw ${p.banner === k ? 'on' : ''}" data-bn="${k}" title="${nm}" style="background:linear-gradient(120deg,${c1},${c2})"></button>`).join('');
    const patPills = PATTERNS.map(([k, n]) => `<button type="button" class="pill ${p.pattern === k ? 'on' : ''}" data-pat="${k}">${n}</button>`).join('');
    const shPills = SHAPES.map(([k, n]) => `<button type="button" class="pill ${p.av.shape === k ? 'on' : ''}" data-sh="${k}">${n}</button>`).join('');
    const frPills = FRAMES.map(([k, n]) => `<button type="button" class="pill ${p.av.frame === k ? 'on' : ''}" data-fr="${k}">${n}</button>`).join('');
    const acSw = ACCENTS.map(([c, n]) => `<button type="button" class="sw ${p.accent === c ? 'on' : ''}" data-ac="${c}" title="${n}" style="background:${c === 'auto' ? 'linear-gradient(135deg,#b6f24a,#2f7a1a)' : c}"></button>`).join('');
    const mainsHTML = HEROES.map(h => {
        const i = p.mains.indexOf(h.name);
        return `<button type="button" class="mp ${i >= 0 ? 'on' : ''}" data-mh="${esc(h.name)}">
            <img src="assets/heroes/${h.file}" alt="" onerror="socorroImagem(this)">
            <span>${esc(h.name)}</span>${i >= 0 ? `<em>${i + 1}</em>` : ''}</button>`;
    }).join('');
    const custom = normalizarLinkCustom(p.links.custom);
    const priv = privacidade(p);
    const presets = presetsNormalizados(p.presets);
    const presetPadrao = presets.find(pr => pr.padrao);
    let html = '';

    if (pTab === 'id') {
        html = `
            <label class="field">Apelido<input data-f="nick" maxlength="20" value="${esc(p.nick)}" placeholder="Como quer ser chamado"></label>
            <label class="field">Pronomes (opcional)<input data-f="pronouns" maxlength="20" value="${esc(p.pronouns)}" placeholder="ex.: ele/dele"></label>
            <label class="field span2">Status<input data-f="status" maxlength="40" value="${esc(p.status)}" placeholder="O que você está fazendo agora?"></label>
            <label class="field span2">Bio<textarea data-f="bio" maxlength="140" placeholder="Conte algo sobre você (até 140 caracteres)">${esc(p.bio)}</textarea></label>
            <label class="field">Título<select data-f="title">${sel(TITLES, p.title)}</select></label>
            <label class="field">Região<select data-f="region">${sel(REGIONS, p.region)}</select></label>
            <label class="field">Disponibilidade<input data-f="avail" maxlength="40" value="${esc(p.avail || '')}" placeholder="ex.: depois das 20h"></label>
            <label class="chk span2" style="margin-top:6px"><input type="checkbox" data-f="lfg" ${p.lfg ? 'checked' : ''}> Estou procurando time <span class="tag vio" style="margin-left:4px">LFG</span></label>
            <div class="pform-sec">Preferências</div>
            <div class="grid2">
                <label class="field">Tema<select data-f="theme">${['auto','dark','light','neon','muted','amber','violet','blue','rose','high-contrast'].map(v => `<option value="${v}" ${p.theme === v ? 'selected' : ''}>${({auto:'Automático (sistema)',dark:'Escuro (Deadlock Classic)',light:'Claro',neon:'Neon',muted:'Suave (Muted)',amber:'Âmbar',violet:'Violeta',blue:'Azul',rose:'Rosa','high-contrast':'Alto Contraste'})[v]}</option>`).join('')}</select></label>
                <label class="field">Idioma<select data-f="lang"><option value="pt-BR" ${p.lang === 'pt-BR' ? 'selected' : ''}>Português (Brasil)</option><option value="en-US" ${p.lang === 'en-US' ? 'selected' : ''}>English (US)</option><option value="es-ES" ${p.lang === 'es-ES' ? 'selected' : ''}>Español</option></select></label>
            </div>
            <p class="field-note" style="margin-top:10px">Tamanho do texto</p>
            <div class="picker-row">
                ${[['pequeno', 'Pequeno'], ['padrao', 'Padrão'], ['grande', 'Grande']]
                    .map(([k, n]) => `<button type="button" class="pill ${(p.texto || 'padrao') === k ? 'on' : ''}" data-texto="${k}">${n}</button>`).join('')}
            </div>
            <label class="chk" style="margin-top:10px"><input type="checkbox" data-f="compact" ${p.compact ? 'checked' : ''}> Layout compacto (menos espaço nos cards)</label>
            <div class="pform-sec">Selos do perfil</div>
            <p class="field-note span2">Escolha os selos que quiser mostrar ao lado do seu nome — pode marcar todos. O selo <b>Verificado</b> aparece como um <b>check azul</b> colado ao seu nome. Eles são <b>cosméticos</b> e escolhidos por você — como o site não tem contas nem servidor, não são uma verificação oficial.</p>
            <div class="badge-pick span2">${badgePickerHTML(p)}</div>
            <div class="pform-sec">Redes sociais</div>
            <label class="field">Discord<input data-f="l_discord" maxlength="30" value="${esc(p.links.discord)}" placeholder="usuário"></label>
            <label class="field">Twitch<input data-f="l_twitch" maxlength="30" value="${esc(p.links.twitch)}" placeholder="canal"></label>
            <label class="field">YouTube<input data-f="l_youtube" maxlength="30" value="${esc(p.links.youtube)}" placeholder="canal"></label>
            <label class="field">X (Twitter)<input data-f="l_x" maxlength="30" value="${esc(p.links.x || '')}" placeholder="@usuario"></label>
            <label class="field">Instagram<input data-f="l_instagram" maxlength="30" value="${esc(p.links.instagram || '')}" placeholder="@usuario"></label>
            <label class="field">TikTok<input data-f="l_tiktok" maxlength="30" value="${esc(p.links.tiktok || '')}" placeholder="@usuario"></label>
            <label class="field">Steam<input data-f="l_steam" maxlength="40" value="${esc(p.links.steam || '')}" placeholder="link ou nome"></label>
            <div class="pform-sec">Link pessoal (opcional)</div>
            <p class="field-note span2">Aparece no seu cartão e no perfil compartilhado. Abre em outra aba, como um site externo.</p>
            <label class="field">Nome do link<input data-f="l_custom_label" maxlength="24" value="${esc(custom.label)}" placeholder="ex.: Meu portfólio"></label>
            <label class="field">Ícone<select data-f="l_custom_icon">${CUSTOM_LINK_ICONS.map(([k, n]) => `<option value="${k}" ${custom.icon === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            <label class="field span2">Endereço<input data-f="l_custom_url" type="url" maxlength="300" value="${esc(custom.url)}" placeholder="https://..."></label>`;
    } else if (pTab === 'game') {
        html = `
            <div class="pform-sec">Heróis principais (até ${MAX_MAINS})</div>
            <p class="field-note">Escolha até ${MAX_MAINS} heróis. Eles aparecem no seu cartão e na sua lista de destaques.</p>
            <input id="mainsSearch" placeholder="Buscar herói..." style="width:100%;margin:10px 0;background:var(--bg-2);border:1px solid var(--border-2);border-radius:8px;padding:10px 12px;color:var(--text)">
            <div class="mp-pick" id="mpPick">${mainsHTML}</div>
            <div class="pform-sec">Minhas builds (até ${SAVED_BUILDS_MAX})</div>
            <p class="field-note">Salve builds na aba Builds com o botão <b>Salvar no perfil</b>. Elas aparecem no seu cartão e no perfil compartilhado.</p>
            ${savedBuildsEditorHTML(p)}`;
    } else if (pTab === 'avatar') {
        const has = !!p.av.img;
        html = `
            <div class="pform-sec">Foto do avatar</div>
            <div class="phbox" id="phbox">
                ${avatarBox(84, p)}
                <div class="phbox-body">
                    <b>${has ? 'Sua foto' : 'Sem foto ainda'}</b>
                    <p>Envie uma imagem (JPG, PNG, WebP, GIF…). Também dá para arrastar uma imagem para cá.</p>
                    <div style="display:flex;gap:8px;flex-wrap:wrap">
                        <label class="btn btn-lime" style="cursor:pointer"><i class="fa-solid fa-camera"></i> ${has ? 'Trocar' : 'Escolher foto'}<input type="file" id="pavFile" accept="image/*" hidden></label>
                        ${has ? `<button type="button" class="btn btn-dark" data-act="avatar-adjust"><i class="fa-solid fa-crop-simple"></i> Reajustar</button>
                        <button type="button" class="btn btn-dark" data-act="avatar-remove"><i class="fa-solid fa-trash"></i> Remover</button>` : ''}
                    </div>
                </div>
            </div>
            ${has && avAdjustOpen ? `<div class="adjust">
                <label>Zoom <input type="range" data-adj="zoom" min="1" max="2.4" step="0.02" value="${p.av.zoom || 1}"></label>
                <label>Horizontal <input type="range" data-adj="px" min="0" max="100" step="1" value="${p.av.px ?? 50}"></label>
                <label>Vertical <input type="range" data-adj="py" min="0" max="100" step="1" value="${p.av.py ?? 50}"></label>
            </div>` : ''}
            <div class="pform-sec">Forma</div>
            <div class="picker-row">${shPills}</div>
            <div class="pform-sec">Moldura</div>
            <div class="picker-row">${frPills}</div>

            <div class="pform-sec">Avatar pronto (arte dos heróis)</div>
            <p class="field-note">Sem foto aí? Clique em um herói para usar a arte dele como seu avatar.</p>
            <div class="av-presets">
                ${HEROES.filter(h => !h.soon).map(h => {
                    const src = 'assets/heroes/' + h.file;
                    return `<button type="button" class="av-preset ${p.av.img === src ? 'on' : ''}" data-avp="${esc(h.file)}" title="${esc(h.name)}"><img src="${esc(src)}" alt="${esc(h.name)}" loading="lazy"></button>`;
                }).join('')}
            </div>
            <div class="picker-row" style="margin-top:10px">
                <button type="button" class="btn btn-dark btn-sm" data-act="avatar-random-hero"><i class="fa-solid fa-shuffle"></i> Sortear herói</button>
                <button type="button" class="btn btn-dark btn-sm" data-act="avatar-clear-color"><i class="fa-solid fa-rotate-left"></i> Cores padrão</button>
            </div>

            <div class="pform-sec">Cor do avatar (quando não tem foto)</div>
            <div class="picker-row av-colors">
                ${AV_COLORS.map(([a, b]) => `<button type="button" class="pill sw ${(p.av.c1 === a && p.av.c2 === b) ? 'on' : ''}" data-avc="${a}|${b}" style="background:linear-gradient(135deg,${a},${b})" title="Usar estas cores"></button>`).join('')}
            </div>
            <div class="grid2" style="margin-top:10px">
                <label class="field">Cor 1<input type="color" data-avcc="c1" value="${p.av.c1 || '#b6f24a'}" style="padding:2px;height:40px"></label>
                <label class="field">Cor 2<input type="color" data-avcc="c2" value="${p.av.c2 || '#2f7a1a'}" style="padding:2px;height:40px"></label>
            </div>`;
    } else if (pTab === 'card') {
        html = `
            <div class="pform-sec">Cor do banner</div>
            <div class="picker-row">${swatches}</div>
            <div class="pform-sec">Padrão</div>
            <div class="picker-row">${patPills}</div>
            <div class="pform-sec">Cores personalizadas</div>
            <div class="grid2">
                <label class="field">Cor 1<input type="color" data-f="bc1" value="${p.bc1}" style="padding:2px;height:40px"></label>
                <label class="field">Cor 2<input type="color" data-f="bc2" value="${p.bc2}" style="padding:2px;height:40px"></label>
            </div>
            <div class="pform-sec">Imagem do banner</div>
            <div class="grid2">
                <label class="field" style="cursor:pointer">Enviar imagem<input type="file" id="bannerFile" accept="image/*" style="padding:8px"></label>
                <button type="button" class="btn btn-dark btn-block" data-act="banner-remove" style="align-self:end;height:44px">Remover imagem</button>
            </div>
            <div class="pform-sec">Presets de visual (até ${PRESETS_MAX})</div>
            <p class="field-note">Salve combinações de banner, cores e moldura para trocar depois. Você pode renomear, duplicar e marcar um como padrão.</p>
            ${presetListHTML(p)}
            ${presetPadrao ? `<button type="button" class="btn btn-dark btn-sm" data-act="preset-default-apply" style="margin-top:10px"><i class="fa-solid fa-star"></i> Aplicar visual padrão: ${esc(presetPadrao.name)}</button>` : ''}
            <div class="preset-add">
                <label class="field">Nome do preset<input id="presetName" maxlength="20" placeholder="ex.: Neon"></label>
                <button type="button" class="btn btn-lime" data-act="preset-save" ${presets.length >= PRESETS_MAX ? 'disabled' : ''}><i class="fa-solid fa-floppy-disk"></i> Salvar visual atual</button>
            </div>
            <div class="pform-sec">Privacidade do cartão público</div>
            <p class="field-note">Desmarque o que não deve aparecer no perfil compartilhado e no cartão público.</p>
            <div class="menu-pick">
                <label class="chk"><input type="checkbox" data-priv="level" ${priv.level ? 'checked' : ''}> Nível e XP</label>
                <label class="chk"><input type="checkbox" data-priv="activity" ${priv.activity ? 'checked' : ''}> Atividade</label>
                <label class="chk"><input type="checkbox" data-priv="achievements" ${priv.achievements ? 'checked' : ''}> Conquistas</label>
                <label class="chk"><input type="checkbox" data-priv="links" ${priv.links ? 'checked' : ''}> Redes sociais e link pessoal</label>
                <label class="chk"><input type="checkbox" data-priv="badges" ${priv.badges ? 'checked' : ''}> Selos do perfil</label>
            </div>
            ${showcaseEditorHTML(p)}
            <div class="pform-sec">Baixar o cartão</div>
            <p class="field-note">Escolha o tamanho da imagem. O cartão do link compartilhado continua o de sempre.</p>
            <label class="chk" style="margin:6px 0 10px"><input type="checkbox" data-f="cardShowcase" ${p.cardShowcase !== false ? 'checked' : ''}> Incluir vitrine no PNG</label>
            <div class="picker-row">
                <button type="button" class="btn btn-dark" data-dl="paisagem"><i class="fa-solid fa-image"></i> Paisagem · 1000×600</button>
                <button type="button" class="btn btn-dark" data-dl="story"><i class="fa-solid fa-mobile-screen"></i> Story · 1080×1920</button>
                <button type="button" class="btn btn-dark" data-dl="quadrado"><i class="fa-solid fa-square"></i> Quadrado — 1080×1080</button>
                <button type="button" class="btn btn-dark" data-dl="banner"><i class="fa-solid fa-panorama"></i> Banner · 1500×500</button>
            </div>
            <div class="pform-sec">QR Code do perfil</div>
            <p class="field-note">Aponte a câmera para abrir seu cartão compartilhado. O QR usa uma versão leve, sem fotos enviadas.</p>
            <div class="qr-box">
                <div id="qrPreview" class="qr-preview"></div>
                <button type="button" class="btn btn-lime" data-act="qr-download"><i class="fa-solid fa-qrcode"></i> Baixar QR Code</button>
            </div>`;
    } else if (pTab === 'site') {
        const cards = { ...PROFILE_DEF.cards, ...(p.cards || {}) };
        const ocultos = Array.isArray(p.menuOculto) ? p.menuOculto : [];
        const secoes = $$('.sidebar-nav .nav-item[data-section]')
            .map(a => [a.dataset.section, a.textContent.trim()])
            .filter(([id]) => id !== 'home' && id !== 'perfil');
        const listaHerois = [...favs.map(heroByName).filter(Boolean), ...PLAYABLE.filter(h => !favs.includes(h.name))];
        const corDestaque = /^#[0-9a-f]{6}$/i.test(p.accent) ? p.accent : '#ff8a3d';
        html = `
            <div class="pform-sec">Cor de destaque</div>
            <p class="field-note">Vale para o <b>site inteiro</b> — botões, títulos, barras e abas. O texto em cima da cor muda sozinho para continuar legível.</p>
            <div class="picker-row">${acSw}</div>
            <div class="grid2" style="margin-top:10px">
                <label class="field">Outra cor<input type="color" data-f="accent" value="${esc(corDestaque)}" style="padding:2px;height:40px"></label>
                <button type="button" class="btn btn-dark btn-block" data-act="accent-auto" style="align-self:end;height:44px"><i class="fa-solid fa-rotate-left"></i> Voltar ao verde</button>
            </div>

            <div class="pform-sec">Fundo do site</div>
            <div class="picker-row">
                <button type="button" class="pill ${p.fundo === 'padrao' ? 'on' : ''}" data-fundo="padrao">Padrão</button>
                <button type="button" class="pill ${p.fundo === 'heroi' ? 'on' : ''}" data-fundo="heroi">Arte do herói</button>
                <button type="button" class="pill ${p.fundo === 'cor' ? 'on' : ''}" data-fundo="cor">Cor sólida</button>
            </div>
            ${p.fundo === 'heroi' ? `
                <label class="field" style="margin-top:10px">Herói do fundo
                    <select data-f="fundoHeroi">
                        <option value="">Primeiro dos favoritos${favs[0] ? ' (' + esc(favs[0]) + ')' : ''}</option>
                        ${listaHerois.map(h => `<option value="${esc(h.name)}" ${h.name === p.fundoHeroi ? 'selected' : ''}>${favs.includes(h.name) ? '★ ' : ''}${esc(h.name)}</option>`).join('')}
                    </select>
                </label>
                <p class="field-note">Os favoritos (★) aparecem primeiro na lista.</p>
            ` : ''}
            ${p.fundo === 'cor' ? `
                <label class="field" style="margin-top:10px">Cor do fundo<input type="color" data-f="fundoCor" value="${esc(p.fundoCor || '#141419')}" style="padding:2px;height:40px"></label>
                <p class="field-note">O site ajusta o tom para o texto continuar legível.</p>
            ` : ''}

            <div class="pform-sec">Menu lateral</div>
            <p class="field-note">Desmarque as abas que você não usa. <b>Home</b> e <b>Meu Perfil</b> ficam sempre no menu.</p>
            <div class="menu-pick">
                ${secoes.map(([id, nome]) => `<label class="chk"><input type="checkbox" data-menusec="${id}" ${ocultos.includes(id) ? '' : 'checked'}> ${esc(nome)}</label>`).join('')}
            </div>
            <button type="button" class="btn btn-dark btn-sm" data-act="menu-all" style="margin-top:10px"><i class="fa-solid fa-eye"></i> Mostrar todas as abas</button>

            <div class="pform-sec">Cartões de herói</div>
            <p class="field-note">Formato</p>
            <div class="picker-row">
                ${[['pen', 'Estandarte'], ['cartao', 'Cartão'], ['quadrado', 'Quadrado'], ['redondo', 'Redondo'], ['lista', 'Lista']]
                    .map(([k, n]) => `<button type="button" class="pill ${(cards.formato || 'pen') === k ? 'on' : ''}" data-cardfmt="${k}">${n}</button>`).join('')}
            </div>
            <p class="field-note" style="margin-top:8px">Estandarte: bandeira com ponta. Cartão: retrato 3:4. Quadrado: arte 1:1. Redondo: avatar em círculo com o nome embaixo. Lista: uma linha por herói, com o nome e o que você escolheu embaixo.</p>
            <p class="field-note" style="margin-top:10px">Tamanho</p>
            <div class="picker-row">
                ${[['compacto', 'Compacto'], ['padrao', 'Padrão'], ['grande', 'Grande']]
                    .map(([k, n]) => `<button type="button" class="pill ${(cards.tamanho || 'padrao') === k ? 'on' : ''}" data-cardsize="${k}">${n}</button>`).join('')}
            </div>
            <p class="field-note" style="margin-top:10px">O que aparece embaixo da arte:</p>
            <div class="menu-pick">
                ${[['papel', 'Papel (Tanque, Carry...)'], ['tier', 'Tier'], ['win', 'Win rate'], ['pick', 'Pick rate'],
                    ['partidas', 'Partidas'], ['kda', 'KDA'], ['diff', 'Dificuldade']]
                    .map(([k, n]) => `<label class="chk"><input type="checkbox" data-cardbadge="${k}" ${cards[k] ? 'checked' : ''}> ${n}</label>`).join('')}
            </div>`;
    } else if (pTab === 'ach') {
        html = `
            <div class="pform-sec">Progresso</div>
            ${levelBlockHTML()}
            <div class="pform-sec">Atividade</div>
            ${activityBlockHTML()}
            <div class="pform-sec">Conquistas</div>
            ${achBlockHTML()}`;
    } else {
        html = `
            <div class="pform-sec">Salvar e restaurar</div>
            <p class="field-note">Tudo é salvo automaticamente neste navegador. Use os botões para gerenciar seus dados.</p>
            <div class="grid2" style="margin-top:6px">
                <button type="button" class="btn btn-lime btn-block" data-act="save"><i class="fa-solid fa-floppy-disk"></i> Salvar</button>
                <button type="button" class="btn btn-dark btn-block" data-act="reset"><i class="fa-solid fa-rotate-left"></i> Redefinir padrão</button>
                <button type="button" class="btn btn-dark btn-block" data-act="export"><i class="fa-solid fa-file-export"></i> Exportar dados</button>
                <label class="btn btn-dark btn-block" style="cursor:pointer"><i class="fa-solid fa-file-import"></i> Importar dados<input type="file" id="importFile" accept="application/json,.json" hidden></label>
            </div>
            <div class="pform-sec">Comparar com amigos</div>
            <p class="field-note">Cole até 3 links de cartões compartilhados, um por linha, para comparar mains, destaques, builds e estilo.</p>
            <div class="compare-add">
                <label class="field">Links dos amigos<textarea id="compareLink" rows="3" placeholder="https://.../#share=...&#10;https://.../#share=..."></textarea></label>
                <button type="button" class="btn btn-lime" data-act="compare"><i class="fa-solid fa-code-compare"></i> Comparar</button>
            </div>
            <div id="compareResult"></div>`;
    }
    form.innerHTML = html;
    if (pTab === 'card') renderProfileQR();
}

function initProfile() {
    const tabs = $('#ptabs'), form = $('#pform');

    // troca de abas
    tabs.addEventListener('click', (e) => {
        const b = e.target.closest('[data-pt]'); if (!b) return;
        pTab = b.dataset.pt;
        renderPTabs(); renderForm();
    });

    // digitação, selects, cores e sliders
    form.addEventListener('input', (e) => {
        const f = e.target.dataset.f;
        if (f) {
            setField(f, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
            saveProfile(); applyProfile();
            if (['nick', 'pronouns', 'status', 'bio', 'title', 'region', 'avail', 'lfg', 'l_discord', 'l_twitch', 'l_youtube', 'l_x', 'l_instagram', 'l_tiktok', 'l_steam', 'l_custom_label', 'l_custom_url', 'l_custom_icon'].includes(f)) touch('id_' + f);
            renderSideCard(); renderProfileView(); updateChip(); updateMeter();
            return;
        }
        if (e.target.id === 'mainsSearch') {
            const q = e.target.value.trim().toLowerCase();
            $$('#mpPick .mp').forEach(b => { b.style.display = !q || b.dataset.mh.toLowerCase().includes(q) ? '' : 'none'; });
            return;
        }
        const adj = e.target.dataset.adj;
        if (adj) { profile.av[adj] = parseFloat(e.target.value); touch('avatar'); commitLight(); return; }
        const avcc = e.target.dataset.avcc;
        if (avcc) { profile.av[avcc] = e.target.value; touch('avatar'); commitLight(); }
    });

    form.addEventListener('change', (e) => {
        if (e.target.id === 'bannerFile') handleBanner(e.target.files[0]);
        else if (e.target.id === 'pavFile') handleAvatar(e.target.files[0]);
        else if (e.target.id === 'importFile') importData(e.target.files[0]);
        else if (e.target.id === 'showcaseType') {
            showcasePickType = e.target.value;
            const pick = $('#showcasePick');
            if (pick) pick.innerHTML = showcaseOptionsHTML(showcasePickType);
            const add = form.querySelector('[data-act="showcase-add"]');
            if (add) add.disabled = !pick || !pick.options.length;
        }
        else if (e.target.id === 'savedBuildHero') {
            const pick = $('#savedBuildPick');
            if (pick) pick.innerHTML = savedBuildOptionsHTML(e.target.value);
        }
        else if (e.target.dataset.f === 'l_custom_url') {
            let v = e.target.value.trim();
            if (v && !/^https?:\/\//i.test(v) && /^[\w.-]+\.[a-z]{2,}(?:[/:?#].*)?$/i.test(v)) v = 'https://' + v;
            e.target.value = v;
            profile.links.custom = { ...normalizarLinkCustom(profile.links.custom), url: v };
            saveProfile(); renderSideCard(); renderProfileView(); updateMeter();
            if (v && !urlExternaSegura(v)) showToast('Use um endereço começando com http:// ou https://', 'error');
        }
        else if (e.target.dataset.f === 'bc1' || e.target.dataset.f === 'bc2') { profile.banner = 'custom'; touch('banner'); commit(); }
        else if (e.target.dataset.f === 'accent') { touch('accent'); commit(); }
        else if (e.target.dataset.menusec) {
            const id = e.target.dataset.menusec;
            const set = new Set(profile.menuOculto || []);
            if (e.target.checked) set.delete(id); else set.add(id);
            profile.menuOculto = [...set];
            touch('menu');
            commitLight();
        } else if (e.target.dataset.cardbadge) {
            profile.cards[e.target.dataset.cardbadge] = e.target.checked;
            touch('cards');
            commitLight();
            renderHeroesGrid();
            renderFavs();
        } else if (e.target.dataset.priv) {
            profile.privacy = { ...privacidade(profile), [e.target.dataset.priv]: e.target.checked };
            touch('privacy');
            commitLight();
        }
    });

    form.addEventListener('click', async (e) => {
        const bn = e.target.closest('[data-bn]'); if (bn) { profile.banner = bn.dataset.bn; profile.bannerImg = ''; touch('banner'); commit(); return; }
        const pat = e.target.closest('[data-pat]'); if (pat) { profile.pattern = pat.dataset.pat; touch('pattern'); commit(); return; }
        const sh = e.target.closest('[data-sh]'); if (sh) { profile.av.shape = sh.dataset.sh; touch('shape'); commit(); return; }
        const fr = e.target.closest('[data-fr]'); if (fr) { profile.av.frame = fr.dataset.fr; touch('frame'); commit(); return; }
        const avp = e.target.closest('[data-avp]'); if (avp) { profile.av.img = 'assets/heroes/' + avp.dataset.avp; profile.av.zoom = 1; profile.av.px = 50; profile.av.py = 50; touch('avatar'); commit(); showToast('Avatar trocado!'); return; }
        const avc = e.target.closest('[data-avc]');
        if (avc) {
            const v = avc.dataset.avc;
            if (!v) { profile.av.c1 = ''; profile.av.c2 = ''; }
            else { const [a, b] = v.split('|'); profile.av.c1 = a; profile.av.c2 = b; }
            touch('avatar'); commit(); return;
        }
        const ac = e.target.closest('[data-ac]'); if (ac) { profile.accent = ac.dataset.ac; touch('accent'); commit(); return; }
        const fd = e.target.closest('[data-fundo]'); if (fd) { profile.fundo = fd.dataset.fundo; touch('fundo'); commit(); return; }
        const cf = e.target.closest('[data-cardfmt]'); if (cf) { profile.cards.formato = cf.dataset.cardfmt; touch('cards'); commit(); renderHeroesGrid(); renderFavs(); return; }
        const cs = e.target.closest('[data-cardsize]'); if (cs) { profile.cards.tamanho = cs.dataset.cardsize; touch('cards'); commit(); renderHeroesGrid(); renderFavs(); return; }
        const tx = e.target.closest('[data-texto]'); if (tx) { profile.texto = tx.dataset.texto; touch('texto'); commit(); return; }
        const dl = e.target.closest('[data-dl]'); if (dl) { baixarCartaoComSeguranca(dl.dataset.dl); return; }
        const mp = e.target.closest('[data-mh]'); if (mp) { toggleMain(mp.dataset.mh); return; }
        const bd = e.target.closest('[data-badge]'); if (bd) { toggleBadge(bd.dataset.badge); return; }
        const act = e.target.closest('[data-act]');
        if (act) {
            const a = act.dataset.act;
            if (a === 'banner-remove') { profile.bannerImg = ''; commit(); showToast('Imagem do banner removida.'); }
            else if (a === 'avatar-remove') { profile.av.img = ''; profile.av.zoom = 1; profile.av.px = 50; profile.av.py = 50; avAdjustOpen = false; touch('avatar'); commit(); showToast('Foto removida.'); }
            else if (a === 'avatar-adjust') { avAdjustOpen = !avAdjustOpen; renderForm(); }
            else if (a === 'avatar-random-hero') { const h = PLAYABLE[Math.floor(Math.random() * PLAYABLE.length)]; profile.av.img = 'assets/heroes/' + h.file; profile.av.zoom = 1; profile.av.px = 50; profile.av.py = 50; touch('avatar'); commit(); showToast('Avatar sorteado: ' + h.name); }
            else if (a === 'avatar-clear-color') { profile.av.c1 = ''; profile.av.c2 = ''; touch('avatar'); commit(); showToast('Cores do avatar restauradas.'); }
            else if (a === 'accent-auto') { profile.accent = 'auto'; touch('accent'); commit(); showToast('Cor de destaque de volta ao verde padrão.'); }
            else if (a === 'menu-all') { profile.menuOculto = []; touch('menu'); commit(); showToast('Todas as abas de volta no menu.'); }
            else if (a === 'save') { saveProfile(); showToast('Perfil salvo!'); }
            else if (a === 'reset') resetProfile();
            else if (a === 'export') exportData();
            else if (a === 'savedbuild-add') {
                const id = (($('#savedBuildPick') || {}).value || '');
                if (id) saveBuildToProfile(id);
            }
            else if (a === 'savedbuild-remove') {
                profile.savedBuilds = savedBuildsNormalizado(profile.savedBuilds).filter(id => id !== act.dataset.id);
                touch('savedBuilds');
                commit();
                showToast('Build removida do perfil.');
            }
            else if (a === 'savedbuild-up' || a === 'savedbuild-down' || a === 'savedbuild-main') {
                const lista = savedBuildsNormalizado(profile.savedBuilds);
                const i = lista.indexOf(act.dataset.id);
                if (i < 0) return;
                if (a === 'savedbuild-main') {
                    if (i > 0) lista.unshift(lista.splice(i, 1)[0]);
                } else if (a === 'savedbuild-up' && i > 0) {
                    [lista[i - 1], lista[i]] = [lista[i], lista[i - 1]];
                } else if (a === 'savedbuild-down' && i < lista.length - 1) {
                    [lista[i + 1], lista[i]] = [lista[i], lista[i + 1]];
                } else return;
                profile.savedBuilds = lista;
                touch('savedBuilds');
                commit();
                if (a === 'savedbuild-main') showToast('Build principal atualizada!');
            }
            else if (a === 'savedbuild-copy') {
                const url = buildShareURL(act.dataset.id);
                try {
                    await navigator.clipboard.writeText(url);
                    showToast('Link da build copiado!');
                } catch (e) {
                    const ta = document.createElement('textarea');
                    ta.value = url;
                    ta.style.position = 'fixed';
                    ta.style.left = '-9999px';
                    document.body.appendChild(ta);
                    ta.select();
                    try { document.execCommand('copy'); showToast('Link da build copiado!'); } catch (e) { showToast('Não foi possível copiar automaticamente.', 'error'); }
                    document.body.removeChild(ta);
                }
            }
            else if (a === 'savedbuild-png') {
                await copiarBuildPNG(act.dataset.id);
            }
            else if (a === 'preset-save') {
                const lista = presetsNormalizados(profile.presets);
                if (lista.length >= PRESETS_MAX) { showToast('Você já tem ' + PRESETS_MAX + ' presets salvos.', 'error'); return; }
                const nome = (($('#presetName') || {}).value || '').trim() || 'Visual ' + (lista.length + 1);
                profile.presets = [...lista, presetAtual(nome, lista.length === 0)];
                touch('presets');
                commit();
                showToast('Preset salvo!');
            }
            else if (a === 'preset-apply') {
                aplicarPreset(presetsNormalizados(profile.presets).find(x => x.id === act.dataset.id));
            }
            else if (a === 'preset-default-apply') {
                const pr = presetsNormalizados(profile.presets).find(x => x.padrao);
                if (!pr) { showToast('Nenhum preset marcado como padrão.', 'error'); return; }
                aplicarPreset(pr);
            }
            else if (a === 'preset-default') {
                const lista = presetsNormalizados(profile.presets);
                const pr = lista.find(x => x.id === act.dataset.id);
                if (!pr) return;
                const marcar = !pr.padrao;
                profile.presets = lista.map(x => ({ ...x, padrao: x.id === pr.id ? marcar : false }));
                touch('presets');
                commit();
                showToast(marcar ? 'Preset marcado como padrão.' : 'Preset padrão desmarcado.');
            }
            else if (a === 'preset-rename') {
                const lista = presetsNormalizados(profile.presets);
                const pr = lista.find(x => x.id === act.dataset.id);
                if (!pr) return;
                const nome = window.prompt('Novo nome do preset:', pr.name);
                if (nome === null) return;
                const limpo = String(nome).trim().slice(0, 20);
                if (!limpo) { showToast('Digite um nome para o preset.', 'error'); return; }
                profile.presets = lista.map(x => x.id === pr.id ? { ...x, name: limpo } : x);
                touch('presets');
                commit();
                showToast('Preset renomeado.');
            }
            else if (a === 'preset-duplicate') {
                const lista = presetsNormalizados(profile.presets);
                if (lista.length >= PRESETS_MAX) { showToast('Você já tem ' + PRESETS_MAX + ' presets salvos.', 'error'); return; }
                const pr = lista.find(x => x.id === act.dataset.id);
                if (!pr) return;
                const copia = {
                    ...pr,
                    id: 'pr' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
                    name: (pr.name + ' cópia').slice(0, 20),
                    padrao: false
                };
                profile.presets = [...lista, copia];
                touch('presets');
                commit();
                showToast('Preset duplicado!');
            }
            else if (a === 'preset-remove') {
                profile.presets = presetsNormalizados(profile.presets).filter(x => x.id !== act.dataset.id);
                touch('presets');
                commit();
                showToast('Preset removido.');
            }
            else if (a === 'qr-download') baixarQRCode();
            else if (a === 'compare') {
                const texto = (($('#compareLink') || {}).value || '');
                const links = [...new Set(texto.split(/\s+/).filter(Boolean))].slice(0, 3);
                if (!links.length) { showToast('Cole pelo menos um link de cartão compartilhado.', 'error'); return; }
                const amigos = links.map(perfilDoLinkCompartilhado).filter(Boolean);
                if (!amigos.length) { showToast('Nenhum link de cartão compartilhado válido foi encontrado.', 'error'); return; }
                perfisComparados = amigos;
                perfilComparado = amigos[0];
                const box = $('#compareResult');
                if (box) {
                    box.innerHTML = amigos.map((p, i) => compararPerfisHTML(p, i)).join('')
                        + `<div class="compare-tools"><button type="button" class="btn btn-dark" data-act="compare-copy"><i class="fa-solid fa-copy"></i> Copiar comparação em texto</button></div>`;
                }
                if (links.length > 3) showToast('Comparei os 3 primeiros links.', 'error');
                else if (amigos.length < links.length) showToast('Alguns links não eram válidos e foram ignorados.', 'error');
            }
            else if (a === 'compare-card') abrirCartaoComparado(Number(act.dataset.index) || 0);
            else if (a === 'compare-download') {
                const p = perfisComparados[Number(act.dataset.index) || 0];
                if (p) baixarCartaoComSeguranca('paisagem', p);
            }
            else if (a === 'compare-copy') copiarComparacao();
            else if (a === 'showcase-add') {
                const tipo = ($('#showcaseType') || {}).value;
                const id = ($('#showcasePick') || {}).value;
                if (!tipo || !id) return;
                if (!showcaseItem(tipo, id)) { showToast('Esse conteúdo não está disponível.', 'error'); return; }
                const lista = showcaseNormalizado(profile.showcase);
                if (lista.length >= SHOWCASE_MAX) { showToast('A vitrine já tem ' + SHOWCASE_MAX + ' destaques.', 'error'); return; }
                if (lista.some(x => x.type === tipo && x.id === id)) { showToast('Esse destaque já está na vitrine.', 'error'); return; }
                lista.push({ type: tipo, id });
                profile.showcase = lista;
                touch('showcase');
                commit();
                showToast('Destaque adicionado!');
            }
            else if (a === 'showcase-remove' || a === 'showcase-up' || a === 'showcase-down') {
                const i = Number(act.dataset.index);
                const lista = showcaseNormalizado(profile.showcase);
                if (!Number.isInteger(i) || !lista[i]) return;
                if (a === 'showcase-remove') { lista.splice(i, 1); showToast('Destaque removido.'); }
                else if (a === 'showcase-up' && i > 0) { [lista[i - 1], lista[i]] = [lista[i], lista[i - 1]]; }
                else if (a === 'showcase-down' && i < lista.length - 1) { [lista[i + 1], lista[i]] = [lista[i], lista[i + 1]]; }
                else return;
                profile.showcase = lista;
                touch('showcase');
                commit();
            }
        }
    });

    // botões do cartão (pré-visualização)
    $('#pavQuick').addEventListener('change', (e) => handleAvatar(e.target.files[0]));
    $('#prand').addEventListener('click', randomizeProfile);
    $('#pdl').addEventListener('click', () => baixarCartaoComSeguranca('paisagem'));
    $('#plink').addEventListener('click', copyLink);
    const pshare = $('#pshare'); if (pshare) pshare.addEventListener('click', shareProfile);
    $('#pcp').addEventListener('click', copyText);

    // botões do perfil grande (topo)
    function toggleEditor() {
        const wrapper = $('#profileEditor');
        const title = $('#editorPerfil');
        const btn = $('#pvEdit');
        if (!wrapper || !title || !btn) return;
        const isHidden = wrapper.classList.toggle('hidden');
        if (isHidden) {
            title.innerHTML = '<i class="fa-solid fa-sliders"></i> Editar perfil';
            btn.innerHTML = '<i class="fa-solid fa-pen"></i> Editar perfil';
        } else {
            title.innerHTML = '<i class="fa-solid fa-sliders"></i> Editar perfil<button type="button" class="btn btn-dark btn-sm" id="closeEditor" aria-label="Fechar editor" style="margin-left:auto"><i class="fa-solid fa-xmark"></i></button>';
            btn.innerHTML = '<i class="fa-solid fa-xmark"></i> Fechar editor';
            // re-attach close button listener
            const closeEditor = $('#closeEditor');
            if (closeEditor) closeEditor.addEventListener('click', (e) => { e.stopPropagation(); toggleEditor(); });
        }
        if (!isHidden) {
            wrapper.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }
    const pvEdit = $('#pvEdit');
    if (pvEdit) pvEdit.addEventListener('click', toggleEditor);
    $('#pvLink').addEventListener('click', copyLink);
    const pvShare = $('#pvShare'); if (pvShare) pvShare.addEventListener('click', shareProfile);
    $('#pvDl').addEventListener('click', () => baixarCartaoComSeguranca('paisagem'));
    $('#pvGrid').addEventListener('click', (e) => {
        const g = e.target.closest('[data-goto]'); if (!g) return;
        pTab = g.dataset.goto; renderPTabs(); renderForm();
        const wrapper = $('#profileEditor');
        if (wrapper && wrapper.classList.contains('hidden')) {
            const title = $('#editorPerfil');
            const btn = $('#pvEdit');
            wrapper.classList.remove('hidden');
            if (title) title.innerHTML = '<i class="fa-solid fa-sliders"></i> Editar perfil<button type="button" class="btn btn-dark btn-sm" id="closeEditor" aria-label="Fechar editor" style="margin-left:auto"><i class="fa-solid fa-xmark"></i></button>';
            if (btn) btn.innerHTML = '<i class="fa-solid fa-xmark"></i> Fechar editor';
            // re-attach close button listener
            const closeEditor = $('#closeEditor');
            if (closeEditor) closeEditor.addEventListener('click', (e) => { e.stopPropagation(); toggleEditor(); });
        }
        const el = $('#profileEditor'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // vitrine: abrir o conteúdo e avisar quando o link pessoal leva para fora
    document.addEventListener('click', (e) => {
        const b = e.target.closest('[data-showcase-open]');
        if (b) {
            e.preventDefault();
            const partes = String(b.dataset.showcaseOpen || '').split(':');
            const tipo = partes.shift();
            const id = partes.join(':');
            const it = showcaseItem(tipo, id);
            if (!it) return;
            const share = $('#shareModal');
            if (share && share.classList.contains('show')) closeOverlay(share);
            it.abrir();
            return;
        }
        const a = e.target.closest('[data-external-link]');
        if (!a) return;
        e.preventDefault();
        const url = urlExternaSegura(a.getAttribute('href'));
        if (!url) { showToast('Esse link não é válido.', 'error'); return; }
        if (confirm('Você vai abrir um site externo:\n' + url + '\n\nContinuar?')) {
            window.open(url, '_blank', 'noopener,noreferrer');
        }
    });

    // arrastar imagem sobre o cartão
    const prev = $('#pprev');
    ['dragover', 'dragleave', 'drop'].forEach(ev => prev.addEventListener(ev, (e) => {
        e.preventDefault();
        if (ev === 'dragover') prev.classList.add('drop');
        else if (ev === 'dragleave') prev.classList.remove('drop');
        else { prev.classList.remove('drop'); const f = e.dataTransfer.files[0]; if (f) handleAvatar(f); }
    }));

    renderProfileUI();
}

function setField(f, v) {
    if (f.startsWith('l_custom_')) {
        const chave = f.slice(9);
        const atual = normalizarLinkCustom(profile.links.custom);
        if (chave === 'label' || chave === 'url' || chave === 'icon') atual[chave] = v;
        profile.links.custom = normalizarLinkCustom(atual);
    } else if (f.startsWith('l_')) profile.links[f.slice(2)] = v;
    else if (f === 'compact' || f === 'lfg' || f === 'cardShowcase') profile[f] = !!v;
    else profile[f] = v;
}

function commit() { saveProfile(); applyProfile(); renderSideCard(); renderProfileUI(); renderHomeFeed(); }
function commitLight() {
    saveProfile(); applyProfile(); renderSideCard(); renderProfileView(); updateChip(); updateMeter(); renderHomeFeed();
    if (pTab === 'card') renderProfileQR();
}

function toggleMain(name) {
    const i = profile.mains.indexOf(name);
    if (i >= 0) profile.mains.splice(i, 1);
    else { if (profile.mains.length >= MAX_MAINS) profile.mains.shift(); profile.mains.push(name); }
    touch('mains');
    commit();
}

function badgePickerHTML(p) {
    const atuais = badgesNormalizados(p && p.badges);
    return BADGES.map(b => {
        const i = atuais.indexOf(b.id);
        return `<button type="button" class="badge-opt ${i >= 0 ? 'on' : ''}" data-badge="${b.id}" style="${badgeStyle(b)}" title="${esc(b.desc)}" aria-pressed="${i >= 0}">
            <i class="fa-solid ${b.icon}"></i> ${esc(b.nome)}${i >= 0 ? '<em><i class="fa-solid fa-check"></i></em>' : ''}</button>`;
    }).join('');
}
function toggleBadge(id) {
    if (!badgePorId(id)) return;
    const atuais = badgesNormalizados(profile.badges);
    const i = atuais.indexOf(id);
    if (i >= 0) atuais.splice(i, 1);
    else atuais.push(id);
    profile.badges = atuais;
    touch('badges');
    commit();
}

function handleAvatar(file) {
    if (!file || !/^image\//.test(file.type)) { showToast('Selecione uma imagem válida.', 'error'); return; }
    const r = new FileReader();
    r.onload = (ev) => {
        const im = new Image();
        im.onload = () => {
            const sc = Math.min(600 / im.width, 600 / im.height, 1);
            const w = Math.max(1, Math.round(im.width * sc)), h = Math.max(1, Math.round(im.height * sc));
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            c.getContext('2d').drawImage(im, 0, 0, w, h);
            profile.av.img = c.toDataURL('image/jpeg', 0.85);
            profile.av.zoom = 1; profile.av.px = 50; profile.av.py = 50;
            avAdjustOpen = false;
            touch('avatar'); commit(); showToast('Foto atualizada!');
        };
        im.onerror = () => showToast('Não foi possível usar essa imagem.', 'error');
        im.src = ev.target.result;
    };
    r.readAsDataURL(file);
}

function handleBanner(file) {
    if (!file || !/^image\//.test(file.type)) { showToast('Selecione uma imagem válida.', 'error'); return; }
    const r = new FileReader();
    r.onload = (ev) => {
        const im = new Image();
        im.onload = () => {
            const sc = Math.min(1200 / im.width, 500 / im.height, 1);
            const w = Math.max(1, Math.round(im.width * sc)), h = Math.max(1, Math.round(im.height * sc));
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            c.getContext('2d').drawImage(im, 0, 0, w, h);
            profile.bannerImg = c.toDataURL('image/jpeg', 0.8);
            touch('banner'); commit(); showToast('Banner atualizado!');
        };
        im.onerror = () => showToast('Não foi possível usar essa imagem.', 'error');
        im.src = ev.target.result;
    };
    r.readAsDataURL(file);
}

function resetProfile() {
    if (!confirm('Redefinir todas as customizações do perfil?')) return;
    const id = profile.id;
    profile = {
        ...PROFILE_DEF, id,
        av: { ...PROFILE_DEF.av },
        links: { ...PROFILE_DEF.links, custom: normalizarLinkCustom(PROFILE_DEF.links.custom) },
        cards: { ...PROFILE_DEF.cards },
        privacy: { ...PROFILE_DEF.privacy },
        nivelCompartilhado: null,
        badges: [],
        menuOculto: [],
        showcase: [],
        savedBuilds: [],
        presets: [],
        cardShowcase: true
    };
    avAdjustOpen = false;
    saveProfile(); applyProfile(); renderProfileUI(); renderHomeFeed();
    showToast('Perfil redefinido.');
}

function randomizeProfile() {
    const rnd = (a) => a[Math.floor(Math.random() * a.length)];
    const p = profile;
    p.banner = rnd(Object.keys(BANNERS).filter(k => k !== 'custom'));
    p.bannerImg = '';
    p.pattern = rnd(PATTERNS)[0];
    p.av.shape = rnd(SHAPES)[0];
    p.av.frame = rnd(FRAMES)[0];
    p.accent = rnd(ACCENTS)[0];
    if (!p.nick) p.nick = 'Jogador' + Math.floor(10 + Math.random() * 89);
    ['banner', 'pattern', 'shape', 'frame', 'accent'].forEach(touch);
    commit(); showToast('Visual sorteado! 🎲');
}

/* ---------- compartilhar / baixar o cartão ---------- */
function cardText(p) {
    const lv = nivelCompartilhadoDe(p) || (p === profile ? level() : null);
    const priv = privacidade(p);
    const mains = p.mains.map(heroByName).filter(Boolean).map(h => h.name).join(', ');
    const lk = priv.links ? linksListTodos(p).map(([k, v]) => `${k}: ${v}`).join(' · ') : '';
    const destaques = showcaseTexto(p);
    const builds = savedBuildsList(p).map(a => a.title).join(' · ');
    const selos = priv.badges ? badgesTexto(p) : '';
    return [
        `${p.nick || 'Jogador'} — Central Deadlock`,
        p.title ? `Título: ${p.title}` : '',
        selos ? `Selos: ${selos}` : '',
        p.region ? `Região: ${p.region}` : '',
        p.status ? `Status: ${p.status}` : '',
        p.lfg ? 'Procurando time: sim' : '',
        p.avail ? `Disponível: ${p.avail}` : '',
        p.bio ? `Bio: ${p.bio}` : '',
        mains ? `Heróis favoritos: ${mains}` : '',
        destaques ? `Destaques: ${destaques}` : '',
        builds ? `Builds salvas: ${builds}` : '',
        lk,
        (priv.level && lv) ? `Nível ${lv.n} · ${rankName(lv.n)} (${lv.xp} XP)` : '',
        `ID ${p.id}`
    ].filter(Boolean).join('\n');
}

function encShare(p) {
    try { return btoa(unescape(encodeURIComponent(JSON.stringify(p)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
    catch (e) { return ''; }
}
function decShare(s) {
    return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));
}
function profileShareURL(p = profile) {
    const dados = (p === profile && privacidade(p).level)
        ? { ...p, nivelCompartilhado: { n: level().n, xp: level().xp } }
        : p;
    return location.href.split('#')[0] + '#share=' + encShare(dados);
}
function perfilParaQR(p) {
    const { fundo, fundoHeroi, fundoCor, menuOculto, cards, theme, lang, compact, texto, ...base } = p;
    const av = p.av || {};
    base.av = { shape: av.shape, frame: av.frame, c1: av.c1 || '', c2: av.c2 || '' };
    base.bannerImg = '';
    base.presets = [];
    if (p === profile && privacidade(p).level) {
        base.nivelCompartilhado = { n: level().n, xp: level().xp };
    }
    return base;
}
function renderProfileQR() {
    const box = $('#qrPreview');
    if (!box) return;
    const gerador = window.qrcode;
    if (typeof gerador !== 'function') {
        box.innerHTML = '<p class="field-note">QR Code indisponível neste navegador.</p>';
        return;
    }
    try {
        const url = profileShareURL(perfilParaQR(profile));
        let qr;
        try {
            qr = gerador(0, 'M');
            qr.addData(url);
            qr.make();
        } catch (e) {
            qr = gerador(0, 'L');
            qr.addData(url);
            qr.make();
        }
        const count = qr.getModuleCount();
        const cell = 8, margin = 4, size = (count + margin * 2) * cell;
        const canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = '#0e1013';
        for (let r = 0; r < count; r++) {
            for (let c = 0; c < count; c++) {
                if (qr.isDark(r, c)) ctx.fillRect((c + margin) * cell, (r + margin) * cell, cell, cell);
            }
        }
        box.innerHTML = '';
        box.appendChild(canvas);
    } catch (e) {
        box.innerHTML = '<p class="field-note">Não foi possível gerar o QR Code. Tente um perfil com menos dados.</p>';
    }
}
function baixarQRCode() {
    const canvas = $('#qrPreview canvas');
    if (!canvas) { showToast('O QR Code ainda não está pronto.', 'error'); return; }
    const nome = (profile.nick || 'perfil').replace(/[^\w\-]+/g, '_') + '-central-deadlock-qr.png';
    salvarCanvas(canvas, nome, 'QR Code baixado!');
}

function copiarTexto(texto, mensagem) {
    const ok = () => showToast(mensagem || 'Copiado!');
    const falha = () => {
        // Fallback sem prompt(): cria textarea temporário
        const ta = document.createElement('textarea');
        ta.value = texto;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); ok(); } catch (e) { showToast('Não foi possível copiar automaticamente.', 'error'); }
        document.body.removeChild(ta);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texto).then(ok).catch(falha);
        return;
    }
    falha();
}

async function copyText() {
    const txt = cardText(profile);
    if (typeof window.cdlTrack === 'function') window.cdlTrack('perfil_copiar_texto');
    try { await navigator.clipboard.writeText(txt); showToast('Texto do cartão copiado!'); }
    catch (e) {
        const ta = document.createElement('textarea');
        ta.value = txt;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); showToast('Texto do cartão copiado!'); } catch (e) { showToast('Não foi possível copiar automaticamente.', 'error'); }
        document.body.removeChild(ta);
    }
}
async function copyLink() {
    const url = profileShareURL();
    if (typeof window.cdlTrack === 'function') window.cdlTrack('perfil_copiar_link');
    try { await navigator.clipboard.writeText(url); showToast('Link do cartão copiado!'); }
    catch (e) {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); showToast('Link do cartão copiado!'); } catch (e) { showToast('Não foi possível copiar automaticamente.', 'error'); }
        document.body.removeChild(ta);
    }
}

/* Compartilhar: no celular abre o menu do próprio aparelho (WhatsApp, Discord...);
   no computador, copia o link. */
async function compartilhar(dados) {
    if (typeof window.cdlTrack === 'function') window.cdlTrack('compartilhar');
    if (navigator.share) {
        try { await navigator.share(dados); return true; }
        catch (erro) { if (erro && erro.name === 'AbortError') return false; }
    }
    const url = dados.url || location.href;
    try { await navigator.clipboard.writeText(url); showToast('Link copiado para compartilhar!'); }
    catch (erro) {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); showToast('Link copiado para compartilhar!'); } catch (e) { showToast('Não foi possível copiar automaticamente.', 'error'); }
        document.body.removeChild(ta);
    }
    return false;
}
function shareProfile() {
    const url = profileShareURL();
    return compartilhar({
        title: (profile.nick || 'Meu perfil') + ' — Central Deadlock',
        text: cardText(profile),
        url
    });
}

function exportData() {
    const data = JSON.stringify({ v: 1, profile, favs, stats }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    baixarArquivo(URL.createObjectURL(blob), 'central-deadlock-perfil.json', true);
    showToast('Dados exportados!');
}

function importData(file) {
    if (!file) return;
    const r = new FileReader();
    r.onload = (ev) => {
        try {
            const d = JSON.parse(ev.target.result);
            if (d.profile) {
                profile = normalizarPerfilCompartilhado(d.profile);
                profile.nivelCompartilhado = null;
                saveProfile();
            }
            if (Array.isArray(d.favs)) { favs = d.favs; store.set('cdl_favs', favs); }
            if (d.stats) { stats = Object.assign(stats, d.stats); saveStats(); }
            applyProfile(); renderProfileUI(); renderFavs(); renderHomeFeed();
            showToast('Dados importados!');
        } catch (e) { showToast('Arquivo inválido.', 'error'); }
    };
    r.readAsText(file);
}

/* ---------- exportar o cartão como imagem (canvas) ---------- */
/* corta um texto com "…" sem passar da largura disponível (usado nos cartões em PNG) */
function cortarTexto(ctx, texto, largura) {
    if (!texto || ctx.measureText(texto).width <= largura) return texto;
    let t = texto;
    while (t.length > 3 && ctx.measureText(t + '…').width > largura) t = t.slice(0, -1);
    return t.trim() + '…';
}
function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}
function shapePath(ctx, x, y, size, shape) {
    const poly = POLY[shape];
    if (poly) {
        ctx.beginPath();
        poly.forEach(([px, py], i) => {
            const cx = x + size / 2 + px * size / 2, cy = y + size / 2 + py * size / 2;
            i ? ctx.lineTo(cx, cy) : ctx.moveTo(cx, cy);
        });
        ctx.closePath();
    } else if (shape === 'circle') {
        ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2); ctx.closePath();
    } else {
        roundRectPath(ctx, x, y, size, size, size * 0.22);
    }
}
let imagensExternasPermitidas = true;
function ehUrlExterna(src) {
    return /^https?:\/\//i.test(String(src || ''));
}
function loadImg(src) {
    const endereco = String(src || '');
    if (!endereco) return Promise.resolve(null);
    const externa = ehUrlExterna(endereco);
    // Imagem de outro site só pode entrar no canvas se o servidor liberar CORS.
    // Sem o crossOrigin o navegador "suja" o canvas e o PNG do cartão não pode
    // ser gerado (o download falha com erro de segurança).
    if (externa && !imagensExternasPermitidas) return Promise.resolve(null);
    return new Promise((res) => {
        const i = new Image();
        if (externa) i.crossOrigin = 'anonymous';
        i.onload = () => res(i);
        i.onerror = () => res(null);
        i.src = endereco;
    });
}
function canvasContaminado(c) {
    if (!c) return false;
    try { c.getContext('2d').getImageData(0, 0, 1, 1); return false; }
    catch (e) { return true; }
}
function drawCover(ctx, im, x, y, w, h) {
    const s = Math.max(w / im.width, h / im.height);
    const dw = im.width * s, dh = im.height * s;
    ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
    const words = String(text).split(/\s+/);
    let line = '', n = 0;
    for (let i = 0; i < words.length; i++) {
        const test = line ? line + ' ' + words[i] : words[i];
        if (ctx.measureText(test).width > maxW && line) {
            if (n === maxLines - 1) {
                let t = line;
                while (ctx.measureText(t + '…').width > maxW && t.length > 1) t = t.slice(0, -1);
                ctx.fillText(t + '…', x, y + n * lh);
                return;
            }
            ctx.fillText(line, x, y + n * lh); n++; line = words[i];
        } else line = test;
    }
    if (line && n < maxLines) ctx.fillText(line, x, y + n * lh);
}

/* Desenha o padrão do banner no PNG baixado (o mesmo desenho que aparece na tela). */
function drawPattern(ctx, padrao, x, y, w, h) {
    if (!padrao || padrao === 'none') return;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const riscos = (cor, esp) => { ctx.strokeStyle = cor; ctx.lineWidth = esp; };

    if (padrao === 'grid') {
        riscos('rgba(255,255,255,.14)', 1);
        for (let px = x; px < x + w; px += 24) { ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h); ctx.stroke(); }
        for (let py = y; py < y + h; py += 24) { ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py); ctx.stroke(); }
    } else if (padrao === 'dots' || padrao === 'dotsbig') {
        const passo = padrao === 'dotsbig' ? 34 : 18, r = padrao === 'dotsbig' ? 4 : 1.6;
        ctx.fillStyle = 'rgba(255,255,255,.30)';
        for (let px = x + passo / 2; px < x + w; px += passo)
            for (let py = y + passo / 2; py < y + h; py += passo) { ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); }
    } else if (padrao === 'diag' || padrao === 'vstripes') {
        riscos('rgba(255,255,255,.12)', 2);
        if (padrao === 'vstripes') {
            for (let px = x; px < x + w; px += 12) { ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h); ctx.stroke(); }
        } else {
            for (let px = x - h; px < x + w; px += 14) { ctx.beginPath(); ctx.moveTo(px, y + h); ctx.lineTo(px + h, y); ctx.stroke(); }
        }
    } else if (padrao === 'checks') {
        const passo = 20;
        ctx.fillStyle = 'rgba(255,255,255,.15)';
        for (let i = 0, px = x; px < x + w; px += passo, i++)
            for (let j = 0, py = y; py < y + h; py += passo, j++)
                if ((i + j) % 2 === 0) ctx.fillRect(px, py, passo, passo);
    } else if (padrao === 'diamonds') {
        riscos('rgba(255,255,255,.10)', 1);
        for (let px = x - h; px < x + w; px += 16) { ctx.beginPath(); ctx.moveTo(px, y + h); ctx.lineTo(px + h, y); ctx.stroke(); }
        for (let px = x; px < x + w + h; px += 16) { ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px - h, y + h); ctx.stroke(); }
    } else if (padrao === 'chevron') {
        riscos('rgba(255,255,255,.16)', 2);
        const largura = 18, altura = 9;
        for (let py = y; py < y + h + altura; py += altura * 2) {
            ctx.beginPath(); ctx.moveTo(x, py);
            for (let px = x; px < x + w; px += largura) { ctx.lineTo(px + largura / 2, py + altura); ctx.lineTo(px + largura, py); }
            ctx.stroke();
        }
    } else if (padrao === 'rays') {
        riscos('rgba(255,255,255,.14)', 3);
        const cx = x + w / 2, cy = y - h * 0.2, alcance = w + h;
        for (let grau = 0; grau < 360; grau += 16) {
            const rad = grau * Math.PI / 180;
            ctx.beginPath(); ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(rad) * alcance, cy + Math.sin(rad) * alcance); ctx.stroke();
        }
    } else if (padrao === 'rings') {
        riscos('rgba(255,255,255,.14)', 2);
        const cx = x + w / 2, cy = y + h * 1.3;
        for (let r = 20; r < w; r += 16) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); }
    } else if (padrao === 'glow') {
        const g = ctx.createRadialGradient(x + w * 0.25, y - h * 0.1, 0, x + w * 0.25, y - h * 0.1, w * 0.75);
        g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    } else if (padrao === 'noise') {
        ctx.fillStyle = 'rgba(255,255,255,.22)';
        for (let i = 0; i < Math.round(w * h / 85); i++) ctx.fillRect(x + Math.random() * w, y + Math.random() * h, 1, 1);
    }
    ctx.restore();
}

function vitrinePngAtiva(p) {
    return p.cardShowcase !== false && showcaseNormalizado(p.showcase).length > 0;
}
async function desenharVitrineCanvas(ctx, p, x, y, w, h, acento, font) {
    const lista = showcaseNormalizado(p.showcase).map(x => showcaseItem(x.type, x.id)).filter(Boolean).slice(0, SHOWCASE_MAX);
    if (!lista.length) return 0;
    const gap = 10;
    const itemW = (w - gap * (lista.length - 1)) / lista.length;
    for (let i = 0; i < lista.length; i++) {
        const it = lista[i], ix = x + i * (itemW + gap);
        ctx.fillStyle = 'rgba(255,255,255,.07)';
        roundRectPath(ctx, ix, y, itemW, h, 10); ctx.fill();
        const lado = h - 16;
        const img = it.img ? await loadImg(it.img) : null;
        if (img) {
            ctx.save(); roundRectPath(ctx, ix + 8, y + 8, lado, lado, 7); ctx.clip();
            drawCover(ctx, img, ix + 8, y + 8, lado, lado); ctx.restore();
        } else {
            ctx.fillStyle = acento; roundRectPath(ctx, ix + 8, y + 8, lado, lado, 7); ctx.fill();
            ctx.fillStyle = '#0c0c0e'; ctx.font = `800 ${Math.round(lado * 0.38)}px ${font}`; ctx.textAlign = 'center';
            ctx.fillText(initials(it.nome), ix + 8 + lado / 2, y + 8 + lado * 0.68); ctx.textAlign = 'left';
        }
        ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(h * 0.22)}px ${font}`;
        ctx.fillText(cortarTexto(ctx, it.nome, itemW - lado - 24), ix + 8 + lado + 8, y + h * 0.44);
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `400 ${Math.round(h * 0.18)}px ${font}`;
        ctx.fillText(cortarTexto(ctx, it.sub, itemW - lado - 24), ix + 8 + lado + 8, y + h * 0.7);
    }
    ctx.textAlign = 'left';
    return h;
}
async function desenharVitrineCanvasLista(ctx, p, x, y, w, h, acento, font) {
    const lista = showcaseNormalizado(p.showcase).map(x => showcaseItem(x.type, x.id)).filter(Boolean).slice(0, SHOWCASE_MAX);
    if (!lista.length) return 0;
    const gap = 6;
    for (let i = 0; i < lista.length; i++) {
        const it = lista[i], iy = y + i * (h + gap);
        ctx.fillStyle = 'rgba(255,255,255,.07)';
        roundRectPath(ctx, x, iy, w, h, 9); ctx.fill();
        const lado = h - 12;
        const img = it.img ? await loadImg(it.img) : null;
        if (img) {
            ctx.save(); roundRectPath(ctx, x + 6, iy + 6, lado, lado, 6); ctx.clip();
            drawCover(ctx, img, x + 6, iy + 6, lado, lado); ctx.restore();
        } else {
            ctx.fillStyle = acento; roundRectPath(ctx, x + 6, iy + 6, lado, lado, 6); ctx.fill();
            ctx.fillStyle = '#0c0c0e'; ctx.font = `800 ${Math.round(lado * 0.38)}px ${font}`; ctx.textAlign = 'center';
            ctx.fillText(initials(it.nome), x + 6 + lado / 2, iy + 6 + lado * 0.68); ctx.textAlign = 'left';
        }
        ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(h * 0.24)}px ${font}`;
        ctx.fillText(cortarTexto(ctx, it.nome, w - lado - 22), x + lado + 16, iy + h * 0.45);
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `400 ${Math.round(h * 0.19)}px ${font}`;
        ctx.fillText(cortarTexto(ctx, it.sub, w - lado - 22), x + lado + 16, iy + h * 0.72);
    }
    ctx.textAlign = 'left';
    return lista.length * h + (lista.length - 1) * gap;
}

function siteLabel() {
    const host = location.host || 'hypedz.github.io';
    const caminho = location.pathname.replace(/index\.html$/, '').replace(/\/$/, '');
    return (host + caminho).replace(/^\/+/, '') || 'central-deadlock';
}

/* desenha os selos nos cartões em PNG (o canvas não usa Font Awesome) */
function corComAlfa(hex, alfa) {
    const [r, g, b] = hexParaRgb(hex);
    return `rgba(${r},${g},${b},${alfa})`;
}
/* check azul de "verificado" desenhado ao lado do nome nos cartões em PNG.
   xFim é onde o nome termina; y é a linha de base do nome. */
function desenharVerificadoCanvas(ctx, p, xFim, y, tam) {
    if (!perfilVerificado(p)) return;
    const raio = tam * 0.4, espaco = tam * 0.2;
    const cx = xFim + espaco + raio, cy = y - tam * 0.4;
    ctx.save();
    ctx.fillStyle = '#1d9bf0';
    ctx.beginPath(); ctx.arc(cx, cy, raio, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = Math.max(1.5, tam * 0.11);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - raio * .46, cy + raio * .02);
    ctx.lineTo(cx - raio * .1, cy + raio * .4);
    ctx.lineTo(cx + raio * .5, cy - raio * .4);
    ctx.stroke();
    ctx.restore();
}
function desenharBadgesCanvas(ctx, p, x, y, larguraMax, font, tam = 16, alinhar = 'left') {
    // "Verificado" não entra na lista: ele aparece como check ao lado do nome
    const lista = badgesVisiveis(p).filter(b => b.id !== 'verificado');
    if (!lista.length) return 0;
    const gap = 8, altura = Math.round(tam * 2.1), espacoLinha = Math.round(tam * 0.6), raio = tam * 0.4;
    ctx.save();
    ctx.font = `800 ${tam}px ${font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const larguras = lista.map(b => Math.round(ctx.measureText(b.nome).width + tam * 2.6));

    // separa em linhas que caibam na largura disponível
    const linhas = [];
    let atual = [], larguraAtual = 0;
    larguras.forEach((w, i) => {
        const extra = atual.length ? gap : 0;
        if (atual.length && larguraAtual + extra + w > larguraMax) {
            linhas.push({ itens: atual, largura: larguraAtual });
            atual = []; larguraAtual = 0;
        }
        larguraAtual += (atual.length ? gap : 0) + w;
        atual.push(i);
    });
    if (atual.length) linhas.push({ itens: atual, largura: larguraAtual });

    const desenhar = (b, cx, cy, w) => {
        // fundo do selo com um leve brilho na cor dele
        const grad = ctx.createLinearGradient(cx, cy, cx, cy + altura);
        grad.addColorStop(0, corComAlfa(b.cor, .22));
        grad.addColorStop(1, 'rgba(10,12,15,.82)');
        ctx.fillStyle = grad;
        roundRectPath(ctx, cx, cy, w, altura, altura / 2); ctx.fill();
        ctx.strokeStyle = corComAlfa(b.cor, .85);
        ctx.lineWidth = Math.max(1, tam * .09); ctx.stroke();

        // círculo colorido com um "check" escuro dentro
        const ccx = cx + tam * 1.05, ccy = cy + altura / 2;
        ctx.fillStyle = b.cor;
        ctx.beginPath(); ctx.arc(ccx, ccy, raio, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0c0c0e';
        ctx.lineWidth = Math.max(1.5, tam * .18);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(ccx - raio * .46, ccy + raio * .02);
        ctx.lineTo(ccx - raio * .1, ccy + raio * .4);
        ctx.lineTo(ccx + raio * .5, ccy - raio * .4);
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.fillText(b.nome, cx + tam * 1.85, ccy + 1);
    };

    linhas.forEach((linha, li) => {
        const cy = y + li * (altura + espacoLinha);
        let cx = alinhar === 'center' ? x - linha.largura / 2
            : alinhar === 'right' ? x - linha.largura
                : x;
        linha.itens.forEach(i => {
            desenhar(lista[i], cx, cy, larguras[i]);
            cx += larguras[i] + gap;
        });
    });

    ctx.restore();
    return linhas.length * altura + (linhas.length - 1) * espacoLinha;
}
async function downloadCard(formato, p = profile) {
    if (formato === 'story') return baixarCartaoStory(p);
    if (formato === 'quadrado') return baixarCartaoQuadrado(p);
    if (formato === 'banner') return baixarCartaoBanner(p);
    const W = 1000, H = 600;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const lime = (p.accent && p.accent !== 'auto') ? p.accent : '#b6f24a';
    const font = 'Inter, "Segoe UI", system-ui, sans-serif';
    const vitrine = vitrinePngAtiva(p);
    const priv = privacidade(p);

    ctx.fillStyle = '#0e1013'; ctx.fillRect(0, 0, W, H);

    // banner
    const bx = 26, by = 26, bw = W - 52, bh = 200;
    ctx.save();
    roundRectPath(ctx, bx, by, bw, bh, 18); ctx.clip();
    let drewImg = false;
    if (p.bannerImg) { const im = await loadImg(p.bannerImg); if (im) { drawCover(ctx, im, bx, by, bw, bh); drewImg = true; } }
    if (!drewImg) {
        const [a, b] = bannerColors(p);
        const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, a); g.addColorStop(1, b);
        ctx.fillStyle = g; ctx.fillRect(bx, by, bw, bh);
        drawPattern(ctx, p.pattern, bx, by, bw, bh);
    }
    ctx.restore();

    // selos no canto do banner (quebram em linhas se não couberem)
    desenharBadgesCanvas(ctx, p, W - 40, 40, W - 80, font, 17, 'right');

    // avatar
    const as = 132, ax = 66, ay = 150;
    const im = p.av.img ? await loadImg(p.av.img) : null;
    if (p.av.frame !== 'none') {
        ctx.fillStyle = p.av.frame === 'gold' ? '#e2b94b' : lime;
        shapePath(ctx, ax - 7, ay - 7, as + 14, p.av.shape); ctx.fill();
    }
    ctx.save();
    shapePath(ctx, ax, ay, as, p.av.shape); ctx.clip();
    if (im) {
        const zoom = p.av.zoom || 1, px = p.av.px ?? 50, py = p.av.py ?? 50;
        const s = Math.max(as / im.width, as / im.height) * zoom;
        const dw = im.width * s, dh = im.height * s;
        ctx.drawImage(im, ax + (as - dw) * (px / 100), ay + (as - dh) * (py / 100), dw, dh);
    } else {
        const [a, b] = bannerColors(p);
        const g = ctx.createLinearGradient(ax, ay, ax + as, ay + as); g.addColorStop(0, a); g.addColorStop(1, b);
        ctx.fillStyle = g; ctx.fillRect(ax, ay, as, as);
    }
    ctx.restore();
    if (!im) {
        ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(as * 0.34)}px ${font}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(avatarInner(p), ax + as / 2, ay + as / 2);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }

    // textos
    const lv = nivelCompartilhadoDe(p) || (p === profile ? level() : null);
    const tx = ax + as + 34;
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = `600 15px ${font}`;
    ctx.fillText('CENTRAL DEADLOCK', tx, by + bh + 44);
    ctx.fillStyle = '#fff'; ctx.font = `800 46px ${font}`;
    const nomeLand = cortarTexto(ctx, (p.nick || 'Seu apelido').slice(0, 22), vitrine ? 380 : W - tx - 40);
    ctx.fillText(nomeLand, tx, by + bh + 94);
    desenharVerificadoCanvas(ctx, p, tx + ctx.measureText(nomeLand).width, by + bh + 94, 46);
    ctx.fillStyle = lime; ctx.font = `700 18px ${font}`;
    ctx.fillText(cortarTexto(ctx, `${p.title || 'Jogador'}${p.region ? ' · ' + p.region : ''}`, vitrine ? 380 : W - tx - 40), tx, by + bh + 126);
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = `400 17px ${font}`;
    if (p.status) ctx.fillText(cortarTexto(ctx, `“${p.status}”`.slice(0, 60), vitrine ? 380 : W - tx - 40), tx, by + bh + 156);
    ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.font = `400 16px ${font}`;
    wrapText(ctx, p.bio || 'Escreva uma bio para aparecer aqui.', tx, by + bh + 190, vitrine ? 380 : W - tx - 40, 22, 2);

    if (vitrine) {
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.font = `700 12px ${font}`;
        ctx.fillText('DESTAQUES', 650, 252);
        await desenharVitrineCanvasLista(ctx, p, 650, 262, 320, 54, lime, font);
    }

    // heróis principais (até 6, numa linha, embaixo da bio)
    const mains = p.mains.map(heroByName).filter(Boolean);
    if (mains.length) {
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.font = `700 13px ${font}`;
        ctx.fillText('HERÓIS PRINCIPAIS', 66, 456);
        let cx = 66; const cy = 466, cw = 120, chh = 40;
        mains.slice(0, MAX_MAINS).forEach((h) => {
            ctx.fillStyle = 'rgba(255,255,255,.07)';
            roundRectPath(ctx, cx, cy, cw, chh, 10); ctx.fill();
            ctx.fillStyle = lime; roundRectPath(ctx, cx + 6, cy + 6, 28, 28, 8); ctx.fill();
            ctx.fillStyle = '#0c0c0e'; ctx.font = `800 12px ${font}`; ctx.textAlign = 'center';
            ctx.fillText(initials(h.name), cx + 20, cy + 25);
            ctx.textAlign = 'left';
            ctx.fillStyle = '#fff'; ctx.font = `700 12px ${font}`;
            ctx.fillText(h.name.slice(0, 11), cx + 40, cy + 19);
            ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `400 10px ${font}`;
            ctx.fillText(h.role || '', cx + 40, cy + 32);
            cx += cw + 8;
        });
    }

    // rodapé
    const lk = priv.links ? linksListTodos(p).map(([k, v]) => `${k}: ${v}`).join('   ') : '';
    if (lk) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `500 15px ${font}`; ctx.fillText(cortarTexto(ctx, lk, 850), 66, 524); }
    if (priv.level && lv) {
        ctx.fillStyle = lime; ctx.font = `700 15px ${font}`;
        ctx.fillText(`Nível ${lv.n} · ${rankName(lv.n)} · ${lv.xp} XP`, 66, 552);
    }
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.font = `500 13px ${font}`;
    ctx.fillText(`ID ${p.id}`, 66, (priv.level && lv) ? 578 : 552);

    baixarPng(c, p, '');
}
/* ---------- cartões em outros tamanhos (story 1080×1920 e banner 1500×500) ---------- */

async function cartaoCapa(ctx, p, x, y, w, h, raio) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, raio); ctx.clip();
    let desenhou = false;
    if (p.bannerImg) { const im = await loadImg(p.bannerImg); if (im) { drawCover(ctx, im, x, y, w, h); desenhou = true; } }
    if (!desenhou) {
        const [a, b] = bannerColors(p);
        const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, a); g.addColorStop(1, b);
        ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
        drawPattern(ctx, p.pattern, x, y, w, h);
    }
    ctx.restore();
}

async function cartaoAvatar(ctx, p, x, y, tamanho, acento) {
    const font = 'Inter, "Segoe UI", system-ui, sans-serif';
    const im = p.av.img ? await loadImg(p.av.img) : null;
    if (p.av.frame !== 'none') {
        ctx.fillStyle = p.av.frame === 'gold' ? '#e2b94b' : acento;
        shapePath(ctx, x - 7, y - 7, tamanho + 14, p.av.shape); ctx.fill();
    }
    ctx.save();
    shapePath(ctx, x, y, tamanho, p.av.shape); ctx.clip();
    if (im) {
        const zoom = p.av.zoom || 1, px = p.av.px ?? 50, py = p.av.py ?? 50;
        const s = Math.max(tamanho / im.width, tamanho / im.height) * zoom;
        const dw = im.width * s, dh = im.height * s;
        ctx.drawImage(im, x + (tamanho - dw) * (px / 100), y + (tamanho - dh) * (py / 100), dw, dh);
    } else {
        const [a, b] = bannerColors(p);
        const g = ctx.createLinearGradient(x, y, x + tamanho, y + tamanho); g.addColorStop(0, a); g.addColorStop(1, b);
        ctx.fillStyle = g; ctx.fillRect(x, y, tamanho, tamanho);
        ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(tamanho * 0.34)}px ${font}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(avatarInner(p), x + tamanho / 2, y + tamanho / 2);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }
    ctx.restore();
}

function cartaoPrincipais(ctx, lista, x, y, largura, altura, acento, font) {
    let cx = x;
    lista.forEach((h) => {
        ctx.fillStyle = 'rgba(255,255,255,.07)';
        roundRectPath(ctx, cx, y, largura, altura, 12); ctx.fill();
        const lado = altura - 16;
        ctx.fillStyle = acento; roundRectPath(ctx, cx + 8, y + 8, lado, lado, 8); ctx.fill();
        ctx.fillStyle = '#0c0c0e'; ctx.font = `800 ${Math.round(lado * 0.4)}px ${font}`; ctx.textAlign = 'center';
        ctx.fillText(initials(h.name), cx + 8 + lado / 2, y + 8 + lado * 0.68);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(altura * 0.26)}px ${font}`;
        ctx.fillText(h.name.slice(0, 13), cx + lado + 18, y + altura * 0.46);
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `400 ${Math.round(altura * 0.2)}px ${font}`;
        ctx.fillText(h.role || '', cx + lado + 18, y + altura * 0.74);
        cx += largura + 12;
    });
    return cx;
}

function baixarArquivo(url, nome, revogar) {
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    a.rel = 'noopener';
    // Navegadores antigos (e alguns celulares) ignoram o atributo download.
    // Nesse caso abrimos a imagem numa aba nova para dar para salvar com o dedo.
    const suporta = 'download' in a;
    if (!suporta) a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (revogar) setTimeout(() => URL.revokeObjectURL(url), 10000);
    return suporta;
}

function salvarCanvas(c, nome, mensagem) {
    const aviso = mensagem || 'Imagem baixada!';
    const fallback = () => {
        try {
            const suporta = baixarArquivo(c.toDataURL('image/png'), nome, false);
            showToast(suporta ? aviso : 'Imagem aberta. Segure para salvar.');
        } catch (e) { showToast('Não foi possível gerar a imagem.', 'error'); }
    };
    if (!c || typeof c.toBlob !== 'function') { fallback(); return; }
    try {
        // Blob evita o limite de tamanho das URLs "data:" e funciona melhor
        // no celular, inclusive com fotos grandes de avatar e banner.
        c.toBlob((blob) => {
            if (!blob) { fallback(); return; }
            const suporta = baixarArquivo(URL.createObjectURL(blob), nome, true);
            showToast(suporta ? aviso : 'Imagem aberta. Segure para salvar.');
        }, 'image/png');
    } catch (e) { fallback(); }
}

function baixarPng(c, p, sufixo) {
    if (canvasContaminado(c)) {
        const erro = new Error('Uma imagem externa bloqueou a geração do cartão.');
        erro.name = 'SecurityError';
        throw erro;
    }
    const nome = (p.nick || 'cartao').replace(/[^\w\-]+/g, '_') + '-central-deadlock' + (sufixo ? '-' + sufixo : '') + '.png';
    salvarCanvas(c, nome, 'Cartão baixado!');
}

async function baixarCartaoComSeguranca(formato, p = profile) {
    try {
        await downloadCard(formato, p);
    } catch (e) {
        if (e && e.name === 'SecurityError') {
            // Alguma imagem de outro site não liberou CORS. Refazemos o cartão
            // sem essas imagens para o download nunca ficar travado.
            imagensExternasPermitidas = false;
            try {
                await downloadCard(formato, p);
                return;
            } catch (e2) {
                console.error('Falha ao gerar o cartão sem imagens externas:', e2);
            } finally {
                imagensExternasPermitidas = true;
            }
        }
        console.error('Falha ao gerar o cartão:', e);
        showToast('Não foi possível gerar o cartão. Tente de novo.', 'error');
    }
}

async function baixarCartaoStory(p) {
    const W = 1080, H = 1920;
    const font = 'Inter, "Segoe UI", system-ui, sans-serif';
    const acento = (p.accent && p.accent !== 'auto') ? p.accent : '#b6f24a';
    const vitrine = vitrinePngAtiva(p);
    const priv = privacidade(p);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const lv = nivelCompartilhadoDe(p) || (p === profile ? level() : null);

    ctx.fillStyle = '#0e1013'; ctx.fillRect(0, 0, W, H);
    await cartaoCapa(ctx, p, 40, 40, W - 80, 700, 26);
    await cartaoAvatar(ctx, p, W / 2 - 125, 610, 250, acento);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = `600 18px ${font}`;
    ctx.fillText('CENTRAL DEADLOCK', W / 2, 935);

    ctx.fillStyle = '#fff'; ctx.font = `800 66px ${font}`;
    const nomeStory = (p.nick || 'Seu apelido').slice(0, 22);
    ctx.fillText(nomeStory, W / 2, 1015);
    desenharVerificadoCanvas(ctx, p, W / 2 + ctx.measureText(nomeStory).width / 2, 1015, 66);

    const alturaSelos = desenharBadgesCanvas(ctx, p, W / 2, 1038, W - 160, font, 18, 'center');
    const extraSelosStory = alturaSelos ? alturaSelos + 10 : 0;
    let y = 1065 + extraSelosStory;
    if (p.pronouns) {
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = `400 24px ${font}`;
        ctx.fillText(p.pronouns.slice(0, 24), W / 2, y); y += 40;
    }
    ctx.fillStyle = acento; ctx.font = `700 26px ${font}`;
    ctx.fillText(`${p.title || 'Jogador'}${p.region ? ' · ' + p.region : ''}`, W / 2, y + 6); y += 46;
    if (p.status) {
        ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = `400 26px ${font}`;
        ctx.fillText(`“${p.status}”`.slice(0, 60), W / 2, y); y += 42;
    }
    ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.font = `400 26px ${font}`;
    wrapText(ctx, p.bio || 'Escreva uma bio para aparecer aqui.', W / 2, y + 30, 860, 38, 3);

    const mains = p.mains.map(heroByName).filter(Boolean).slice(0, MAX_MAINS);
    let yLinks = 1500 + extraSelosStory;
    if (mains.length) {
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.font = `700 17px ${font}`;
        ctx.fillText('HERÓIS PRINCIPAIS', W / 2, 1400 + extraSelosStory);
        const largura = 300, altura = 96, porLinha = 3;
        for (let i = 0; i < mains.length; i += porLinha) {
            const linha = mains.slice(i, i + porLinha);
            const total = linha.length * largura + (linha.length - 1) * 12;
            cartaoPrincipais(ctx, linha, (W - total) / 2, 1435 + extraSelosStory + (i / porLinha) * (altura + 12), largura, altura, acento, font);
        }
        ctx.textAlign = 'center';
        const linhas = Math.ceil(mains.length / porLinha);
        yLinks = 1435 + extraSelosStory + linhas * (altura + 12) + 20;
    }
    if (vitrine) {
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.font = `700 17px ${font}`;
        ctx.fillText('DESTAQUES', W / 2, yLinks);
        await desenharVitrineCanvas(ctx, p, 80, yLinks + 15, W - 160, 64, acento, font);
        ctx.textAlign = 'center';
        yLinks += 105;
    }
    const lk = priv.links ? linksListTodos(p).map(([k, v]) => `${k}: ${v}`).join('   ') : '';
    if (lk) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = `500 23px ${font}`; ctx.fillText(cortarTexto(ctx, lk, W - 120), W / 2, yLinks); }
    if (priv.level && lv) {
        ctx.fillStyle = acento; ctx.font = `700 26px ${font}`;
        ctx.fillText(`Nível ${lv.n} · ${rankName(lv.n)} · ${lv.xp} XP`, W / 2, yLinks + 70);
    }
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.font = `500 21px ${font}`;
    ctx.fillText(`ID ${p.id}`, W / 2, yLinks + ((priv.level && lv) ? 106 : 70));

    ctx.fillStyle = 'rgba(255,255,255,.32)'; ctx.font = `600 19px ${font}`;
    ctx.fillText('central-deadlock · ' + siteLabel(), W / 2, 1845);
    ctx.textAlign = 'left';

    baixarPng(c, p, 'story');
}

async function baixarCartaoQuadrado(p) {
    const W = 1080, H = 1080;
    const font = 'Inter, "Segoe UI", system-ui, sans-serif';
    const acento = (p.accent && p.accent !== 'auto') ? p.accent : '#b6f24a';
    const vitrine = vitrinePngAtiva(p);
    const priv = privacidade(p);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const lv = nivelCompartilhadoDe(p) || (p === profile ? level() : null);

    ctx.fillStyle = '#0e1013'; ctx.fillRect(0, 0, W, H);
    await cartaoCapa(ctx, p, 32, 32, W - 64, 220, 26);
    await cartaoAvatar(ctx, p, W / 2 - 70, 170, 140, acento);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = `600 18px ${font}`;
    ctx.fillText('CENTRAL DEADLOCK', W / 2, 350);
    ctx.fillStyle = '#fff'; ctx.font = `800 56px ${font}`;
    const nomeQuad = (p.nick || 'Seu apelido').slice(0, 22);
    ctx.fillText(nomeQuad, W / 2, 405);
    desenharVerificadoCanvas(ctx, p, W / 2 + ctx.measureText(nomeQuad).width / 2, 405, 56);

    const alturaSelos = desenharBadgesCanvas(ctx, p, W / 2, 424, W - 160, font, 20, 'center');
    const extraSelos = alturaSelos ? alturaSelos + 22 : 0;
    let y = 430 + extraSelos;
    if (p.pronouns) {
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = `400 22px ${font}`;
        ctx.fillText(p.pronouns.slice(0, 24), W / 2, y); y += 30;
    }
    ctx.fillStyle = acento; ctx.font = `700 24px ${font}`;
    ctx.fillText(`${p.title || 'Jogador'}${p.region ? ' · ' + p.region : ''}`, W / 2, y + 6); y += 36;
    if (p.status) {
        ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = `400 23px ${font}`;
        ctx.fillText(`“${p.status}”`.slice(0, 60), W / 2, y); y += 30;
    }
    ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.font = `400 23px ${font}`;
    wrapText(ctx, p.bio || 'Escreva uma bio para aparecer aqui.', W / 2, y + 26, 820, 28, 2);

    const mains = p.mains.map(heroByName).filter(Boolean).slice(0, MAX_MAINS);
    let yLinks = 630 + extraSelos;
    if (mains.length) {
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.font = `700 15px ${font}`;
        ctx.fillText('HERÓIS PRINCIPAIS', W / 2, 610 + extraSelos);
        const largura = 300, altura = 64, porLinha = 3;
        for (let i = 0; i < mains.length; i += porLinha) {
            const linha = mains.slice(i, i + porLinha);
            const total = linha.length * largura + (linha.length - 1) * 12;
            cartaoPrincipais(ctx, linha, (W - total) / 2, 622 + extraSelos + (i / porLinha) * (altura + 8), largura, altura, acento, font);
        }
        ctx.textAlign = 'center';
        const linhas = Math.ceil(mains.length / porLinha);
        yLinks = 622 + extraSelos + linhas * (altura + 8) + 12;
    }

    if (vitrine) {
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.font = `700 15px ${font}`;
        ctx.fillText('DESTAQUES', W / 2, yLinks);
        await desenharVitrineCanvas(ctx, p, 80, yLinks + 12, W - 160, 60, acento, font);
        ctx.textAlign = 'center';
        yLinks += 90;
    }

    let yFooter = yLinks;
    const lk = priv.links ? linksListTodos(p).map(([k, v]) => `${k}: ${v}`).join('   ') : '';
    if (lk) {
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = `500 20px ${font}`;
        ctx.fillText(cortarTexto(ctx, lk, W - 120), W / 2, yFooter + 16);
        yFooter += 32;
    }
    if (priv.level && lv) {
        ctx.fillStyle = acento; ctx.font = `700 22px ${font}`;
        ctx.fillText(`Nível ${lv.n} · ${rankName(lv.n)} · ${lv.xp} XP`, W / 2, yFooter + 16);
        yFooter += 32;
    }
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.font = `500 18px ${font}`;
    ctx.fillText(`ID ${p.id}`, W / 2, yFooter + 16);
    ctx.fillStyle = 'rgba(255,255,255,.32)'; ctx.font = `600 16px ${font}`;
    ctx.fillText('central-deadlock · ' + siteLabel(), W / 2, 1040);
    ctx.textAlign = 'left';

    baixarPng(c, p, 'quadrado');
}

async function baixarCartaoBanner(p) {
    const W = 1500, H = 500;
    const font = 'Inter, "Segoe UI", system-ui, sans-serif';
    const acento = (p.accent && p.accent !== 'auto') ? p.accent : '#b6f24a';
    const vitrine = vitrinePngAtiva(p);
    const priv = privacidade(p);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const lv = nivelCompartilhadoDe(p) || (p === profile ? level() : null);

    ctx.fillStyle = '#0e1013'; ctx.fillRect(0, 0, W, H);
    await cartaoCapa(ctx, p, 0, 0, W, H, 0);
    ctx.fillStyle = 'rgba(10, 12, 15, .82)'; ctx.fillRect(0, 0, W, H);

    await cartaoAvatar(ctx, p, 48, 100, 300, acento);

    const x = 400;
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = `600 16px ${font}`;
    ctx.fillText('CENTRAL DEADLOCK', x, 95);
    ctx.fillStyle = '#fff'; ctx.font = `800 54px ${font}`;
    const nomeBanner = cortarTexto(ctx, (p.nick || 'Seu apelido').slice(0, 24), vitrine ? 600 : 1040);
    ctx.fillText(nomeBanner, x, 165);
    desenharVerificadoCanvas(ctx, p, x + ctx.measureText(nomeBanner).width, 165, 54);
    ctx.fillStyle = acento; ctx.font = `700 22px ${font}`;
    ctx.fillText(cortarTexto(ctx, `${p.title || 'Jogador'}${p.region ? ' · ' + p.region : ''}`, vitrine ? 600 : 1040), x, 205);
    const alturaSelos = desenharBadgesCanvas(ctx, p, x, 218, vitrine ? 600 : 1040, font, 17);
    const extraSelos = alturaSelos ? alturaSelos + 8 : 0;
    if (p.status) {
        ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = `400 19px ${font}`;
        ctx.fillText(cortarTexto(ctx, `“${p.status}”`.slice(0, 64), vitrine ? 600 : 1040), x, 240 + extraSelos);
    }
    ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.font = `400 18px ${font}`;
    wrapText(ctx, p.bio || 'Escreva uma bio para aparecer aqui.', x, 282 + extraSelos, vitrine ? 600 : 1040, 24, 2);

    if (vitrine) {
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.font = `700 13px ${font}`;
        ctx.fillText('DESTAQUES', 1040, 92);
        await desenharVitrineCanvasLista(ctx, p, 1040, 102, 410, 48, acento, font);
    }

    const mainsBanner = p.mains.map(heroByName).filter(Boolean).slice(0, MAX_MAINS);
    if (mainsBanner.length) {
        const largura = mainsBanner.length > 4 ? 170 : 220;
        cartaoPrincipais(ctx, mainsBanner, x, 340 + extraSelos, largura, 64, acento, font);
    }

    const lk = priv.links ? linksListTodos(p).map(([k, v]) => `${k}: ${v}`).join('   ') : '';
    ctx.textAlign = 'right';
    if (priv.level && lv) {
        ctx.fillStyle = acento; ctx.font = `700 18px ${font}`;
        ctx.fillText(`Nível ${lv.n} · ${rankName(lv.n)} · ${lv.xp} XP`, W - 48, 452);
    }
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.font = `500 16px ${font}`;
    ctx.fillText(`ID ${p.id}`, W - 48, (priv.level && lv) ? 478 : 452);
    ctx.textAlign = 'left';
    if (lk) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = `500 15px ${font}`; ctx.fillText(cortarTexto(ctx, lk, 730), x, 470); }
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.font = `600 14px ${font}`;
    ctx.fillText(siteLabel(), 48, 478);

    baixarPng(c, p, 'banner');
}

/* ---------- cartão compartilhado por link ---------- */
function checkSharedCard() {
    const m = location.hash.match(/^#share=(.+)$/);
    if (!m) return;
    let raw;
    try { raw = decShare(m[1]); } catch (e) { return; }
    if (!raw || typeof raw !== 'object') return;
    const p = normalizarPerfilCompartilhado(raw);
    const box = $('#shareModalBox'); if (!box) return;
    box.innerHTML = `<button type="button" class="modal-close" data-close="shareModal" aria-label="Fechar">&times;</button>
        <div class="modal-head"><h2>Cartão compartilhado</h2><p>Este cartão veio de um link. Os dados ficam salvos no próprio link.</p></div>
        <div style="max-width:380px;margin:10px auto 0">${profileCardHTML(p)}</div>
        <div class="modal-foot"><button type="button" class="btn btn-lime" data-close="shareModal">Fechar</button></div>`;
    openOverlay($('#shareModal'));
    history.replaceState(null, '', location.pathname + location.search);
}

/* ---------- link direto para uma build ---------- */
function checkBuildLink() {
    const m = location.hash.match(/^#build=(.+)$/);
    if (!m) return;
    let id = '';
    try { id = decodeURIComponent(m[1]); } catch (e) { return; }
    if (!BUILDS.some(a => a.id === id)) return;
    openArticle(id);
    history.replaceState(null, '', location.pathname + location.search);
}

/* ================= aparência do site (aba "Site") ================= */

function hexParaRgb(hex) {
    let h = String(hex || '').replace('#', '').trim();
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    if (!isFinite(n)) return [182, 242, 74];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbParaHex(rgb) {
    return '#' + rgb.map(c => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0')).join('');
}
function luminanciaRgb(rgb) {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
}
function misturarRgb(rgb, alvo, quanto) {
    return rgb.map((c, i) => c + (alvo[i] - c) * quanto);
}
/* clareia (tema escuro) ou escurece (tema claro) a cor escolhida até ela ficar legível */
function ajustarDestaque(hex, tema) {
    let rgb = hexParaRgb(hex);
    const escuro = tema !== 'light';
    const alvo = escuro ? [255, 255, 255] : [0, 0, 0];
    for (let i = 0; i < 24; i++) {
        const l = luminanciaRgb(rgb);
        // 0.15 deixa o texto com contraste de pelo menos 4.5:1 no tema claro
        if (escuro ? l >= 0.30 : l <= 0.15) break;
        rgb = misturarRgb(rgb, alvo, 0.09);
    }
    return rgb;
}
/* mesma ideia para a cor de fundo: o texto do site não pode sumir */
function ajustarFundo(hex, tema) {
    let rgb = hexParaRgb(hex);
    const escuro = tema !== 'light';
    const alvo = escuro ? [0, 0, 0] : [255, 255, 255];
    for (let i = 0; i < 24; i++) {
        const l = luminanciaRgb(rgb);
        if (escuro ? l <= 0.045 : l >= 0.86) break;
        rgb = misturarRgb(rgb, alvo, 0.1);
    }
    return rgbParaHex(rgb);
}

function aplicarDestaque() {
    const root = document.documentElement.style;
    const escolhida = (profile.accent && profile.accent !== 'auto') ? profile.accent : '';
    if (!escolhida) {
        root.removeProperty('--lime');
        root.removeProperty('--lime-rgb');
        root.removeProperty('--on-lime');
        return;
    }
    const rgb = ajustarDestaque(escolhida, profile.theme);
    root.setProperty('--lime', rgbParaHex(rgb));
    root.setProperty('--lime-rgb', rgb.map(c => Math.round(c)).join(', '));
    root.setProperty('--on-lime', luminanciaRgb(rgb) > 0.18 ? '#0c0c0e' : '#ffffff');
}

function aplicarFundo() {
    const body = document.body;
    body.classList.remove('fundo-heroi', 'fundo-cor');
    body.style.backgroundImage = '';
    body.style.backgroundColor = '';
    const modo = profile.fundo || 'padrao';
    if (modo === 'heroi') {
        const nome = profile.fundoHeroi || favs[0] || '';
        const hero = nome ? heroByName(nome) : null;
        if (hero) {
            body.style.backgroundImage = "linear-gradient(rgba(var(--bg-rgb), .84), rgba(var(--bg-rgb), .95)), url('assets/capas/" + slugJS(hero.name) + ".webp')";
            body.style.backgroundSize = 'cover, cover';
            body.style.backgroundPosition = 'center center, center top';
            body.style.backgroundAttachment = 'fixed, fixed';
            body.style.backgroundRepeat = 'no-repeat, no-repeat';
            body.classList.add('fundo-heroi');
        }
    } else if (modo === 'cor') {
        body.style.backgroundColor = ajustarFundo(profile.fundoCor || '#141419', profile.theme);
        body.classList.add('fundo-cor');
    }
}

function aplicarMenu() {
    const ocultos = Array.isArray(profile.menuOculto) ? profile.menuOculto : [];
    $$('.sidebar-nav .nav-item[data-section]').forEach(a => {
        a.classList.toggle('oculto', ocultos.includes(a.dataset.section));
    });
    // esconde o título do grupo (Jogo / Comunidade) quando não sobrou nada nele
    $$('.sidebar-nav .nav-bloco').forEach(bloco => {
        const grupo = bloco.querySelector('.nav-group');
        if (!grupo) return;
        const temVisivel = [...bloco.children].some(el => !el.classList.contains('nav-group') && !el.classList.contains('oculto'));
        grupo.classList.toggle('oculto', !temVisivel);
    });
}

function applyProfile() {
    if (window.aplicarTema) window.aplicarTema(profile.theme);
    else document.documentElement.setAttribute('data-theme', profile.theme);
    document.body.classList.toggle('compact', !!profile.compact);
    // tamanho do texto: muda a base do site inteiro (todas as medidas em rem acompanham)
    const tamTexto = { pequeno: '15px', padrao: '16px', grande: '18px' }[profile.texto] || '16px';
    document.documentElement.style.fontSize = tamTexto;
    aplicarDestaque();
    aplicarFundo();
    aplicarMenu();
    const fmt = (profile.cards || {}).formato || 'pen';
    document.body.classList.toggle('cards-cartao', fmt === 'cartao');
    document.body.classList.toggle('cards-quadrado', fmt === 'quadrado');
    document.body.classList.toggle('cards-redondo', fmt === 'redondo');
    document.body.classList.toggle('cards-lista', fmt === 'lista');
    const tam = (profile.cards || {}).tamanho || 'padrao';
    document.body.classList.toggle('cards-pequeno', tam === 'compacto');
    document.body.classList.toggle('cards-grande', tam === 'grande');
}

function updateChip() {
    const nick = profile.nick || 'Jogador';
    $('#chipName').textContent = nick;
    $('#chipId').textContent = profile.id;
    const chip = $('#chipAvatar');
    if (profile.av.img) { chip.style.backgroundImage = `url('${profile.av.img}')`; chip.textContent = ''; }
    else { chip.style.backgroundImage = ''; chip.textContent = nick.charAt(0).toUpperCase(); }
}

/* ================= toast ================= */
function initToast() { /* usa showToast */ }
function showToast(msg, type = 'success') {
    const toast = $('#toast');
    const icon = toast.querySelector('i');
    $('#toast-msg').textContent = msg;
    icon.className = type === 'error' ? 'fa-solid fa-circle-exclamation' : 'fa-solid fa-check-circle';
    toast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove('show'), 2600);
}

/* ================= CARTÃO DO HERÓI (imagem) =================
   Desenha um cartão 1080x1350 no canvas (com as artes que já estão no
   site, então funciona até offline) para baixar ou compartilhar. */
const CARTAO_L = 1080;
const CARTAO_A = 1350;
const numeroBR = (n) => Number(n || 0).toLocaleString('pt-BR');

function carregarImagem(src) {
    return new Promise((ok, erro) => {
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = () => erro(new Error('imagem não carregou: ' + src));
        img.src = src;
    });
}

function desenharCover(g, img, x, y, w, h, focoX = 0.5, focoY = 0.5) {
    const escala = Math.max(w / img.width, h / img.height);
    const lw = img.width * escala, lh = img.height * escala;
    g.drawImage(img, x - (lw - w) * focoX, y - (lh - h) * focoY, lw, lh);
}

function textoQuebrado(g, texto, largura, maxLinhas) {
    const palavras = String(texto).split(/\s+/);
    const linhas = [];
    let atual = '';
    palavras.forEach(palavra => {
        const teste = atual ? atual + ' ' + palavra : palavra;
        if (!atual || g.measureText(teste).width <= largura) atual = teste;
        else { linhas.push(atual); atual = palavra; }
    });
    if (atual) linhas.push(atual);
    if (linhas.length > maxLinhas) {
        linhas.length = maxLinhas;
        linhas[maxLinhas - 1] = linhas[maxLinhas - 1].replace(/\s+\S*$/, '') + '…';
    }
    return linhas;
}

function fonteTamanho(g, texto, familia, tamanho, peso, larguraMax) {
    let t = tamanho;
    g.font = `${peso} ${t}px ${familia}`;
    while (t > 40 && g.measureText(texto).width > larguraMax) {
        t -= 2;
        g.font = `${peso} ${t}px ${familia}`;
    }
    return t;
}

async function gerarCartao(hero) {
    try { await document.fonts.ready; } catch (e) { /* segue com a fonte do sistema */ }
    try { await document.fonts.load('800 78px Poppins'); } catch (e) { /* idem */ }

    const base = document.createElement('canvas');
    base.width = CARTAO_L;
    base.height = CARTAO_A;
    const g = base.getContext('2d');
    const alturaArte = 760;

    // fundo
    const fundo = g.createLinearGradient(0, 0, CARTAO_L, CARTAO_A);
    fundo.addColorStop(0, '#0b0d10');
    fundo.addColorStop(1, '#161b22');
    g.fillStyle = fundo;
    g.fillRect(0, 0, CARTAO_L, CARTAO_A);

    const brilho = g.createRadialGradient(140, CARTAO_A - 120, 20, 140, CARTAO_A - 120, 760);
    brilho.addColorStop(0, 'rgba(182,242,74,.20)');
    brilho.addColorStop(1, 'rgba(182,242,74,0)');
    g.save();
    g.beginPath();
    g.rect(0, alturaArte, CARTAO_L, CARTAO_A - alturaArte);
    g.clip();
    g.fillStyle = brilho;
    g.fillRect(0, 0, CARTAO_L, CARTAO_A);
    g.restore();

    // arte: usa a capa larga; se o herói não tiver, usa o retrato
    g.save();
    g.beginPath();
    g.rect(0, 0, CARTAO_L, alturaArte);
    g.clip();
    let desenhou = false;
    try {
        const capa = await carregarImagem('assets/capas/' + slugJS(hero.name) + '.webp');
        // nas capas do site o herói fica no lado direito: puxa o recorte para lá
        desenharCover(g, capa, 0, 0, CARTAO_L, alturaArte, 0.72, 0.3);
        desenhou = true;
    } catch (e) { desenhou = false; }
    if (!desenhou && hero.file) {
        try {
            const retrato = await carregarImagem('assets/heroes/' + hero.file);
            // sem capa: usa o retrato grande à direita (fica mais nítido que esticar)
            const alt = 700;
            const larg = Math.round(alt * retrato.width / retrato.height);
            const x = CARTAO_L - larg - 24;
            const y = alturaArte - alt;
            g.save();
            g.beginPath();
            if (g.roundRect) g.roundRect(x, y, larg, alt, 28); else g.rect(x, y, larg, alt);
            g.clip();
            g.drawImage(retrato, x, y, larg, alt);
            g.restore();
        } catch (e) { /* fica só o fundo */ }
    }
    g.restore();

    // painel de baixo: cor sólida em toda a largura, para a arte terminar sem emenda
    g.fillStyle = '#0b0d10';
    g.fillRect(0, alturaArte, CARTAO_L, CARTAO_A - alturaArte);

    // degradê de transição: a arte vai sumindo dentro do painel
    const sombra = g.createLinearGradient(0, alturaArte * 0.28, 0, alturaArte);
    sombra.addColorStop(0, 'rgba(11,13,16,0)');
    sombra.addColorStop(0.55, 'rgba(11,13,16,.6)');
    sombra.addColorStop(1, 'rgba(11,13,16,1)');
    g.fillStyle = sombra;
    g.fillRect(0, alturaArte * 0.28, CARTAO_L, alturaArte * 0.72);

    // marca
    g.textAlign = 'left';
    g.fillStyle = '#b6f24a';
    g.font = '800 30px Poppins, Inter, sans-serif';
    g.fillText('CENTRAL DEADLOCK', 64, 94);
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.font = '600 22px Inter, sans-serif';
    g.fillText('números reais do Deadlock', 64, 128);

    // nome
    g.fillStyle = '#ffffff';
    const tamNome = fonteTamanho(g, hero.name, 'Poppins, Inter, sans-serif', 82, '800', CARTAO_L - 128);
    g.font = `800 ${tamNome}px Poppins, Inter, sans-serif`;
    g.fillText(hero.name, 64, 846);

    // cargo · arquétipo · tier
    const partes = [hero.role, hero.arch && hero.arch !== '—' ? hero.arch : '', hero.real ? 'Tier ' + hero.tier : ''].filter(Boolean);
    g.fillStyle = 'rgba(255,255,255,.62)';
    g.font = '600 30px Inter, sans-serif';
    g.fillText(partes.join('  ·  '), 64, 894);

    // win rate grande
    if (hero.real) {
        g.fillStyle = '#b6f24a';
        g.font = '800 118px Poppins, Inter, sans-serif';
        g.fillText(hero.win + '%', 60, 1030);
        g.fillStyle = 'rgba(255,255,255,.58)';
        g.font = '600 26px Inter, sans-serif';
        g.fillText('de vitória', 68, 1068);

        // coluna da direita
        g.fillStyle = '#ffffff';
        g.font = '800 44px Poppins, Inter, sans-serif';
        g.fillText(Number(hero.pick) >= 0.1 ? hero.pick + '%' : '<0,1%', 560, 962);
        g.fillStyle = 'rgba(255,255,255,.55)';
        g.font = '600 23px Inter, sans-serif';
        g.fillText('de escolha', 562, 994);
        if (hero.partidas) {
            g.fillStyle = '#ffffff';
            g.font = '800 44px Poppins, Inter, sans-serif';
            g.fillText(numeroBR(hero.partidas), 560, 1052);
            g.fillStyle = 'rgba(255,255,255,.55)';
            g.font = '600 23px Inter, sans-serif';
            g.fillText('partidas analisadas', 562, 1084);
        }
    } else {
        g.fillStyle = 'rgba(255,255,255,.8)';
        g.font = '800 46px Poppins, Inter, sans-serif';
        g.fillText('Números chegando', 64, 1030);
        g.fillStyle = 'rgba(255,255,255,.55)';
        g.font = '600 24px Inter, sans-serif';
        g.fillText('o herói é novo: os dados aparecem quando houver partidas', 64, 1070);
    }

    // build mais usada
    const build = (typeof BUILDS !== 'undefined' ? BUILDS : []).find(b => String(b.heroPage || '').endsWith(slugJS(hero.name) + '.html'));
    const topBuild = build && build.builds && build.builds.length ? build.builds[0] : null;
    if (topBuild) {
        g.fillStyle = 'rgba(255,255,255,.45)';
        g.font = '700 22px Inter, sans-serif';
        g.fillText('BUILD MAIS USADA', 64, 1146);
        g.fillStyle = 'rgba(255,255,255,.92)';
        g.font = '600 28px Inter, sans-serif';
        const linhas = textoQuebrado(g, topBuild.nome, CARTAO_L - 128, 2);
        linhas.forEach((linha, i) => g.fillText(linha, 64, 1186 + i * 38));
    }

    // rodapé
    g.fillStyle = 'rgba(255,255,255,.45)';
    g.font = '600 23px Inter, sans-serif';
    g.fillText('hypedz.github.io/central-deadlock', 64, CARTAO_A - 58);
    g.textAlign = 'right';
    g.fillText('dados: deadlock-api.com', CARTAO_L - 64, CARTAO_A - 58);
    g.textAlign = 'left';

    // cantos arredondados (fora fica transparente)
    const saida = document.createElement('canvas');
    saida.width = CARTAO_L;
    saida.height = CARTAO_A;
    const gs = saida.getContext('2d');
    gs.beginPath();
    if (gs.roundRect) gs.roundRect(0, 0, CARTAO_L, CARTAO_A, 44);
    else gs.rect(0, 0, CARTAO_L, CARTAO_A);
    gs.clip();
    gs.drawImage(base, 0, 0);
    return saida;
}

function baixarCartao(canvas, hero) {
    canvas.toBlob((blob) => {
        if (!blob) { showToast('Não consegui gerar a imagem', 'error'); return; }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'central-deadlock-' + slugJS(hero.name) + '.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        showToast('Cartão baixado!');
    }, 'image/png');
}

async function compartilharCartao(canvas, hero) {
    const blob = await new Promise(ok => canvas.toBlob(ok, 'image/png'));
    if (!blob) { showToast('Não consegui gerar a imagem', 'error'); return; }
    const arquivo = new File([blob], 'central-deadlock-' + slugJS(hero.name) + '.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
        try {
            await navigator.share({
                files: [arquivo],
                title: hero.name + ' — Central Deadlock',
                text: hero.real ? `${hero.name}: ${hero.win}% de vitória em ${numeroBR(hero.partidas)} partidas.` : hero.name + ' — Central Deadlock'
            });
            return;
        } catch (e) {
            if (e && e.name === 'AbortError') return;
        }
    }
    baixarCartao(canvas, hero);
}

async function abrirCartao(nome) {
    const hero = heroByName(nome);
    const box = $('#cartaoBox');
    const modal = $('#cartaoModal');
    if (!hero || !box || !modal) return;

    box.innerHTML = '<p class="cartao-carregando"><i class="fa-solid fa-spinner fa-spin"></i> Montando o cartão...</p>';
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';

    let canvas = null;
    try {
        canvas = await gerarCartao(hero);
    } catch (e) {
        box.innerHTML = '<button class="modal-close" data-close="cartaoModal" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button><p class="cartao-carregando">Não consegui montar o cartão agora. Tente de novo.</p>';
        return;
    }

    box.innerHTML = `<button class="modal-close" data-close="cartaoModal" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
        <h2 class="modal-title">Cartão do ${esc(hero.name)}</h2>
        <p class="modal-text">Imagem pronta para mandar no WhatsApp, Discord ou Instagram. ${hero.real ? 'Os números são os mesmos do site.' : ''}</p>
        <img class="cartao-img" src="${canvas.toDataURL('image/png')}" alt="Cartão do ${esc(hero.name)} com win rate, pick rate e build mais usada">
        <div class="cartao-acoes">
            <button type="button" class="btn btn-lime" id="cartaoBaixar"><i class="fa-solid fa-download"></i> Baixar imagem</button>
            <button type="button" class="btn btn-dark" id="cartaoCompartilhar"><i class="fa-solid fa-share-nodes"></i> Compartilhar</button>
        </div>`;

    const baixar = $('#cartaoBaixar');
    if (baixar) baixar.addEventListener('click', () => baixarCartao(canvas, hero));
    const comp = $('#cartaoCompartilhar');
    if (comp) comp.addEventListener('click', () => compartilharCartao(canvas, hero));
}
