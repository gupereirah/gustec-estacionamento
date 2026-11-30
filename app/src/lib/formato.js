// Formatação e conversão de datas, valores e rótulos (usado no servidor e nas páginas).
// O banco guarda data/hora em UTC no formato 'AAAA-MM-DD HH:MM:SS' (padrão do SQLite).
// A exibição usa o horário de Brasília (UTC-3, sem horário de verão desde 2019).

const FUSO_MS = 3 * 60 * 60 * 1000;
const dois = (n) => String(n).padStart(2, '0');

/** 'AAAA-MM-DD HH:MM:SS' (UTC) → Date */
export function paraData(sql) {
  return sql ? new Date(sql.replace(' ', 'T') + 'Z') : null;
}

/** Date → 'AAAA-MM-DD HH:MM:SS' (UTC) */
export function paraSql(data) {
  return data.toISOString().slice(0, 19).replace('T', ' ');
}

/** Data digitada em um <input type="date"> (dia de Brasília) → Date do início desse dia */
export function inicioDoDia(aaaammdd) {
  return new Date(`${aaaammdd}T00:00:00-03:00`);
}

export function formatarDataHora(sql) {
  const d = paraData(sql);
  if (!d || Number.isNaN(d.getTime())) return '—';
  const l = new Date(d.getTime() - FUSO_MS);
  return `${dois(l.getUTCDate())}/${dois(l.getUTCMonth() + 1)}/${l.getUTCFullYear()} ${dois(l.getUTCHours())}:${dois(l.getUTCMinutes())}`;
}

/** 'AAAA-MM-DD' → 'DD/MM/AAAA' */
export function formatarData(sql) {
  return sql ? sql.slice(0, 10).split('-').reverse().join('/') : '—';
}

export function formatarMoeda(valor) {
  if (valor === null || valor === undefined) return '—';
  const [inteiro, centavos] = Number(valor).toFixed(2).split('.');
  return `R$ ${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${centavos}`;
}

export function formatarDuracao(minutos) {
  const dias = Math.floor(minutos / 1440);
  const horas = Math.floor((minutos % 1440) / 60);
  const min = minutos % 60;
  return [dias ? `${dias}d` : '', dias || horas ? `${horas}h` : '', `${dois(min)}min`].filter(Boolean).join(' ');
}

export function formatarCpf(cpf) {
  return cpf?.length === 11 ? cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : (cpf ?? '');
}

export function formatarTelefone(tel) {
  if (!tel) return '—';
  return tel.length === 11
    ? tel.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
    : tel.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
}

// Rótulos das enumerações do diagrama de classes
export const TIPO_VEICULO = { carro: 'Carro', moto: 'Moto' };
export const TIPO_VAGA = { carro: 'Carro', moto: 'Moto', pcd: 'PCD' };
export const STATUS_VAGA = { livre: 'Livre', ocupada: 'Ocupada', manutencao: 'Em manutenção' };
export const STATUS_ESTADIA = { aberta: 'Aberta', fechada: 'Fechada', cancelada: 'Cancelada' };
export const FORMA_PAGAMENTO = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  cartao_debito: 'Cartão de débito',
  cartao_credito: 'Cartão de crédito'
};
export const PERFIL = { operador: 'Operador', supervisor: 'Supervisor', gerente: 'Gerente' };
export const TIPO_OCORRENCIA = {
  avaria: 'Avaria no veículo',
  objeto: 'Objeto esquecido',
  vaga: 'Problema na vaga',
  outro: 'Outro'
};
export const STATUS_OCORRENCIA = { aberta: 'Aberta', resolvida: 'Resolvida' };
